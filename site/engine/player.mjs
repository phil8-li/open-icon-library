/**
 * Icon animation playback engine — honors every rule from icon-animation-skill:
 * - 50ms hover intent (`ICON_FX_INTENT_MS`)
 * - One-shot stories play to exact rest and never snap on early pointer leave
 * - Held stories (`holds: true`) stay at pose while hovered and reverse 1.4x faster on leave
 * - Clean rest restoration (swaps back to exact unmodified static SVG when settled)
 * - Global speed control (1x, 0.5x, 0.25x) for craft inspection
 * - Reduced motion (`prefers-reduced-motion: reduce`): nothing plays
 */

import { sampleKeyframes, EASES } from "./physics.mjs";

export const ICON_FX_INTENT_MS = 50;
export const ICON_FX_LEAVE_RATE = 1.4;
const CLICK_HOLD_AFTER_MS = 500;

export function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A reversible `requestAnimationFrame` driver for SVG path morphs or attribute interpolation
 * (`folder`, `mail`, `eye`, `flag`, `globe`, `corner-radius`, `book-open`, `home` door, `sliders`).
 * Shares the same lifecycle as WAAPI animations: supports playbackRate, reverse(rate), cancel(), finished.
 */
export class MorphTween {
  constructor({ duration, delay = 0, holds = false, onUpdate, onFinish }) {
    this.duration = duration;
    this.delay = delay;
    this.holds = holds;
    this.onUpdate = onUpdate;
    this.onFinish = onFinish;
    this.rate = 1;
    this.direction = 1; // 1 forward, -1 reverse
    this.elapsed = -delay; // ms along [0, duration]
    this.lastTs = null;
    this.rafId = null;
    this.stopped = false;
    this.state = "running"; // running | held | finished | cancelled
    this._resolve = null;
    this.finished = new Promise((r) => {
      this._resolve = r;
    });
    this._tick = this._tick.bind(this);
    this.rafId = requestAnimationFrame(this._tick);
  }

  setRate(rate) {
    this.rate = Math.max(0.05, rate);
  }

  reverse(leaveRate = ICON_FX_LEAVE_RATE) {
    if (this.stopped || this.state === "cancelled") return;
    this.direction = -1;
    this.rate = Math.abs(this.rate) * leaveRate;
    if (this.elapsed > this.duration) this.elapsed = this.duration;
    if (this.state === "held" || this.state === "finished") {
      this.state = "running";
      this.lastTs = null;
      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  cancel() {
    this.stopped = true;
    this.state = "cancelled";
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this._resolve?.();
  }

  _tick(ts) {
    if (this.stopped) return;
    if (this.lastTs === null) this.lastTs = ts;
    const dt = Math.min(50, ts - this.lastTs) * this.rate;
    this.lastTs = ts;
    this.elapsed += dt * this.direction;

    if (this.direction === 1) {
      if (this.elapsed >= this.duration) {
        this.onUpdate(1, this.duration);
        if (this.holds) {
          this.state = "held";
          this.rafId = null;
          return;
        }
        this.state = "finished";
        this.rafId = null;
        this.onFinish?.();
        this._resolve?.();
        return;
      }
      const u = this.elapsed <= 0 ? 0 : this.elapsed / this.duration;
      this.onUpdate(u, Math.max(0, this.elapsed));
    } else {
      if (this.elapsed <= 0) {
        this.onUpdate(0, 0);
        this.state = "finished";
        this.rafId = null;
        this.onFinish?.();
        this._resolve?.();
        return;
      }
      const u = Math.min(1, this.elapsed / this.duration);
      this.onUpdate(u, this.elapsed);
    }
    this.rafId = requestAnimationFrame(this._tick);
  }
}

/**
 * Execution context handed to each story's `animate(svg, ctx)` function.
 * Collects all WAAPI `Animation`s and `MorphTween`s so the player can pause, slow-mo,
 * hold, reverse on leave, and cleanly restore the exact static SVG at rest.
 */
export class StoryRun {
  constructor(slot, originalSvg, story, playbackRate = 1) {
    this.slot = slot;
    this.originalSvg = originalSvg;
    this.story = story;
    this.baseRate = playbackRate;
    this.holds = Boolean(story.holds);
    this.waapis = [];
    this.tweens = [];
    this.cleanups = [];
    this.state = "running"; // running | held | reversing | finished | cancelled
    this.doneCallbacks = [];

    // Clone the original SVG into the slot so rest restoration is a 100% exact swap back.
    this.stageSvg = originalSvg.cloneNode(true);
    this.stageSvg.dataset.fxActive = "true";
    this.slot.replaceChildren(this.stageSvg);
  }

  /** Animate an SVG element with sampled physics tracks `{ x, y, rotate, opacity }`. */
  track(el, tracks, duration = this.story.duration) {
    if (!el) return null;
    const keyframes = sampleKeyframes(tracks, duration, { holds: this.holds });
    return this.waapi(el, keyframes, {
      duration,
      easing: "linear",
      fill: this.holds ? "forwards" : "none",
    });
  }

  /** Animate an SVG element with explicit WAAPI keyframes. */
  waapi(el, keyframes, opts = {}) {
    if (!el) return null;
    const anim = el.animate(keyframes, {
      duration: opts.duration ?? this.story.duration,
      delay: opts.delay ?? 0,
      easing: opts.easing ?? "linear",
      fill: opts.fill ?? (this.holds ? "forwards" : "none"),
    });
    anim.playbackRate = this.baseRate;
    this.waapis.push(anim);
    return anim;
  }

  /**
   * Draw an SVG stroked path smoothly using `getTotalLength()`.
   * Retracts cleanly in 75ms (L-46: no 1-frame disappearance), then draws start-to-end.
   * For `mode: "loop"` (L-20 continuous 360° loop), sweeps a traveling trace cleanly around the closed loop.
   * For `mode: "appear"` (added marks that appear from 0 to full length), grows cleanly from start.
   */
  draw(el, { duration = this.story.duration, delay = 0, mode = "retract-draw", ease = "draw" } = {}) {
    if (!el || typeof el.getTotalLength !== "function") return null;
    const L = el.getTotalLength();
    if (!L || !Number.isFinite(L)) return null;

    if (mode === "appear") {
      el.style.strokeDasharray = `${L} ${L + 4}`;
      el.style.strokeDashoffset = `${L}`;
      this.cleanups.push(() => {
        el.style.strokeDasharray = "";
        el.style.strokeDashoffset = "";
      });
      const kf = [
        { offset: 0, strokeDashoffset: `${L}`, opacity: 0.01 },
        { offset: 0.06, strokeDashoffset: `${L}`, opacity: 1 },
        { offset: 1, strokeDashoffset: "0", opacity: 1 },
      ];
      return this.waapi(el, kf, {
        duration,
        delay,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: this.holds ? "forwards" : "both",
      });
    }

    if (mode === "loop") {
      // L-20 continuous 360° circuit with whole silhouette (>=75% visible at every frame)
      const seg = L * 0.78;
      const gap = L * 0.22;
      const easeFn = EASES.soft;
      const steps = Math.max(24, Math.round(duration / 16));
      const frames = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const p = easeFn(u);
        // Gap smoothly opens over first 14%, holds full loop, closes cleanly over last 14%
        const gScale =
          u < 0.14 ? u / 0.14 : u > 0.86 ? (1 - u) / 0.14 : 1;
        const curGap = Math.max(0.01, gap * gScale);
        const curSeg = Math.max(0.01, L - curGap);
        frames.push({
          offset: u,
          strokeDasharray: `${curSeg.toFixed(2)} ${curGap.toFixed(2)}`,
          strokeDashoffset: `${(-p * L).toFixed(2)}`,
        });
      }
      frames[frames.length - 1] = {
        offset: 1,
        strokeDasharray: `${L.toFixed(2)} 0`,
        strokeDashoffset: `${(-L).toFixed(2)}`,
      };
      this.cleanups.push(() => {
        el.style.strokeDasharray = "";
        el.style.strokeDashoffset = "";
      });
      return this.waapi(el, frames, { duration, delay, easing: "linear", fill: "none" });
    }

    // Default: "retract-draw" — 75ms animated retract forward, 1ms jump while empty, smooth draw start -> end
    const retractShare = Math.min(0.18, 75 / duration);
    const drawStart = retractShare + 0.015;
    const drawEnd = 0.92;
    const easeFn = EASES[ease] ?? EASES.draw;
    const steps = Math.max(24, Math.round(duration / 14));
    const frames = [];

    el.style.strokeDasharray = `${L} ${L + 6}`;
    this.cleanups.push(() => {
      el.style.strokeDasharray = "";
      el.style.strokeDashoffset = "";
    });

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      let off;
      if (u <= retractShare) {
        const k = u / retractShare;
        off = -L * EASES.out(k);
      } else if (u < drawStart) {
        off = L;
      } else if (u <= drawEnd) {
        const k = (u - drawStart) / (drawEnd - drawStart);
        off = L * (1 - easeFn(k));
      } else {
        off = 0;
      }
      frames.push({ offset: u, strokeDashoffset: `${off.toFixed(2)}` });
    }
    return this.waapi(el, frames, { duration, delay, easing: "linear", fill: "none" });
  }

  /** Register a reversible rAF morph/update tween. */
  morph({ duration = this.story.duration, delay = 0, onUpdate }) {
    const t = new MorphTween({
      duration,
      delay,
      holds: this.holds,
      onUpdate,
    });
    t.setRate(this.baseRate);
    this.tweens.push(t);
    return t;
  }

  /** Starts watching completion for one-shot stories (or held arrival). */
  start() {
    if (this.holds) {
      // Wait for arrival; stay held until release() is called
      const all = [
        ...this.waapis.map((a) => a.finished.catch(() => {})),
      ];
      Promise.all(all).then(() => {
        if (this.state === "running") {
          this.state = "held";
        }
      });
      return;
    }

    const all = [
      ...this.waapis.map((a) => a.finished.catch(() => {})),
      ...this.tweens.map((t) => t.finished.catch(() => {})),
    ];
    Promise.all(all).then(() => {
      if (this.state === "running") {
        this._restoreRest("finished");
      }
    });
  }

  /** Reverses a held story at 1.4x speed back to exact rest. */
  release() {
    if (!this.holds || this.state === "reversing" || this.state === "finished" || this.state === "cancelled") {
      return;
    }
    this.state = "reversing";
    const reverseRate = this.baseRate * ICON_FX_LEAVE_RATE;
    const promises = [];

    for (const anim of this.waapis) {
      try {
        anim.playbackRate = -reverseRate;
        if (anim.playState === "finished") anim.play();
        promises.push(anim.finished.catch(() => {}));
      } catch {
        // ignore
      }
    }
    for (const tw of this.tweens) {
      tw.reverse(ICON_FX_LEAVE_RATE);
      promises.push(tw.finished.catch(() => {}));
    }

    Promise.all(promises).then(() => {
      if (this.state === "reversing") {
        this._restoreRest("finished");
      }
    });
  }

  setRate(rate) {
    this.baseRate = rate;
    for (const anim of this.waapis) {
      const sign = anim.playbackRate < 0 ? -1 : 1;
      anim.playbackRate = sign * rate * (sign < 0 ? ICON_FX_LEAVE_RATE : 1);
    }
    for (const tw of this.tweens) {
      tw.setRate(rate);
    }
  }

  cancel() {
    if (this.state === "finished" || this.state === "cancelled") return;
    this._restoreRest("cancelled");
  }

  onDone(cb) {
    this.doneCallbacks.push(cb);
  }

  _restoreRest(finalState) {
    this.state = finalState;
    for (const anim of this.waapis) {
      try {
        anim.cancel();
      } catch {
        // ignore
      }
    }
    for (const tw of this.tweens) tw.cancel();
    for (const fn of this.cleanups) fn();
    if (this.slot.contains(this.stageSvg)) {
      this.slot.replaceChildren(this.originalSvg);
    }
    for (const cb of this.doneCallbacks) cb(finalState);
  }
}

/**
 * Manages icon playback on a container of tiles (`[data-fx-host]`).
 * Supports hover intent (50ms), click replay, Replay All, speed control, and auto-loop preview.
 */
export class IconMotionPlayer {
  constructor(storiesByName) {
    this.stories = storiesByName;
    this.playbackRate = 1;
    this.activeRuns = new WeakMap(); // slot -> StoryRun
    this.intentTimers = new WeakMap(); // host -> timeoutId
    this.clickHoldTimers = new WeakMap(); // host -> timeoutId
  }

  setPlaybackRate(rate) {
    this.playbackRate = rate;
  }

  bindHost(host, slot, iconName) {
    const story = this.stories[iconName];
    if (!story) return;

    // Preserve the pristine rest SVG on the slot
    const originalSvg = slot.querySelector("svg");
    if (!originalSvg) return;
    slot._oilOriginalSvg = originalSvg;
    slot._oilIconName = iconName;

    host.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return; // Never hover-trigger on touch
      if (prefersReducedMotion()) return;
      window.clearTimeout(this.intentTimers.get(host));
      window.clearTimeout(this.clickHoldTimers.get(host));
      const tid = window.setTimeout(() => {
        this.playSlot(slot, { restart: false });
      }, ICON_FX_INTENT_MS);
      this.intentTimers.set(host, tid);
    });

    host.addEventListener("pointerleave", () => {
      window.clearTimeout(this.intentTimers.get(host));
      const run = this.activeRuns.get(slot);
      if (run && run.holds) {
        run.release();
      }
    });
  }

  playSlot(slot, { restart = true, releaseAfterHold = false } = {}) {
    if (prefersReducedMotion()) return null;
    const iconName = slot._oilIconName;
    const originalSvg = slot._oilOriginalSvg;
    const story = this.stories[iconName];
    if (!story || !originalSvg) return null;

    const existing = this.activeRuns.get(slot);
    if (existing) {
      if (!restart && (existing.state === "running" || existing.state === "held")) {
        return existing;
      }
      existing.cancel();
    }

    const run = new StoryRun(slot, originalSvg, story, this.playbackRate);
    this.activeRuns.set(slot, run);
    try {
      story.animate(run.stageSvg, run);
      run.start();
    } catch (err) {
      console.error(`[icon-motion] Failed to play "${iconName}":`, err);
      run.cancel();
      return null;
    }

    run.onDone(() => {
      if (this.activeRuns.get(slot) === run) {
        this.activeRuns.delete(slot);
      }
    });

    if (releaseAfterHold && run.holds) {
      const host = slot.closest("[data-fx-host]") || slot;
      window.clearTimeout(this.clickHoldTimers.get(host));
      const holdMs = Math.round(story.duration / this.playbackRate) + CLICK_HOLD_AFTER_MS;
      const tid = window.setTimeout(() => {
        if (!host.matches(":hover") && this.activeRuns.get(slot) === run) {
          run.release();
        }
      }, holdMs);
      this.clickHoldTimers.set(host, tid);
    }

    return run;
  }

  stopSlot(slot) {
    const existing = this.activeRuns.get(slot);
    if (existing) existing.cancel();
  }
}
