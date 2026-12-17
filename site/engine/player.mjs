/**
 * Authoritative single-clock icon animation playback engine for @phil8-li/open-icon-library.
 *
 * Guarantees:
 * - Single authoritative story clock (`renderAt(ms)`) driving paused WAAPI effects AND SVG
 *   morphs in exact lockstep — zero desync after dropped frames, speed changes, or reversal
 * - Mid-reverse re-hover calls `resumeForward()` smoothly from the exact playhead (zero snap!)
 * - Deterministic `seek(ms)`, `pause()`, and `resume()` for frame-exact inspection & scrubbing
 * - Continuous unwrapped `retract-draw` dash cycle (`0 -> -L -> -(L+gap) -> -(2L+gap)`) so
 *   WAAPI never flashes the complete stroke through offset `0`
 * - Live playback-rate propagation across all active runs preserving the `1.4x` leave rate
 * - Disposer returned from `bindHost()` (zero listener leaks) + live `prefers-reduced-motion` subscription
 */

import { sampleKeyframes, EASES, clamp01 } from "./physics.mjs";

export const ICON_FX_INTENT_MS = 50;
export const ICON_FX_LEAVE_RATE = 1.4;
const CLICK_HOLD_AFTER_MS = 500;

export function prefersReducedMotion() {
  return Boolean(
    typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Execution context handed to each story's `animate(svg, ctx)` function.
 * Drives both WAAPI animations and SVG morph callbacks from one authoritative `currentTime`.
 */
export class StoryRun {
  constructor(slot, originalSvg, story, playbackRate = 1) {
    this.slot = slot;
    this.originalSvg = originalSvg;
    this.story = story;
    this.duration = Math.max(1, story.duration || 600);
    this.baseRate = Math.max(0.05, playbackRate);
    this.holds = Boolean(story.holds);
    this.waapis = [];
    this.morphs = []; // { duration, delay, onUpdate }
    this.cleanups = [];
    this.doneCallbacks = [];
    this.heldCallbacks = [];
    this.timeListeners = [];

    this.state = "idle"; // idle | running | paused | held | reversing | seeking | finished | cancelled
    this.direction = 1;
    this.currentTime = 0;
    this._anchorTime = 0;
    this._anchorTs = null;
    this._rafId = null;

    // Clone the original SVG into the slot so rest restoration is a 100% exact swap back.
    this.stageSvg = originalSvg.cloneNode(true);
    this.stageSvg.dataset.fxActive = "true";
    this.slot.replaceChildren(this.stageSvg);
    this._tick = this._tick.bind(this);
  }

  /** Animate an SVG element with sampled physics tracks `{ x, y, rotate, opacity }`. */
  track(el, tracks, duration = this.story.duration, opts = {}) {
    if (!el) return null;
    const keyframes = sampleKeyframes(tracks, duration, { holds: this.holds, end: opts.end ?? null });
    return this.waapi(el, keyframes, {
      duration,
      delay: opts.delay ?? 0,
      easing: "linear",
      fill: "both",
    });
  }

  /** Register a paused WAAPI effect driven strictly by the run's authoritative clock. */
  waapi(el, keyframes, opts = {}) {
    if (!el) return null;
    const dur = opts.duration ?? this.story.duration;
    const delay = opts.delay ?? 0;
    if (delay + dur > this.duration) this.duration = delay + dur;
    const anim = el.animate(keyframes, {
      duration: dur,
      delay,
      easing: opts.easing ?? "linear",
      fill: opts.fill ?? "both",
    });
    anim.pause();
    anim.currentTime = 0;
    this.waapis.push(anim);
    return anim;
  }

  /**
   * Draw an SVG stroked path smoothly using `getTotalLength()`.
   * - `retract-draw` (default): continuous unwrapped dash cycle `0 -> -L -> -(L+gap) -> -(2L+gap)`
   *   so interpolation crosses the empty gap instead of flashing full stroke through offset 0 (P1.4).
   * - `loop`: continuous 360° circuit preserving >= 78% of the silhouette at every frame.
   * - `appear`: draws added marks cleanly from 0 to full length.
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
        fill: "both",
      });
    }

    if (mode === "loop") {
      const gap = L * 0.22;
      const easeFn = EASES.soft;
      const steps = Math.max(24, Math.round(duration / 16));
      const frames = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const p = easeFn(u);
        const gScale = u < 0.14 ? u / 0.14 : u > 0.86 ? (1 - u) / 0.14 : 1;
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
      return this.waapi(el, frames, { duration, delay, easing: "linear", fill: "both" });
    }

    // Continuous unwrapped "retract-draw": 0 -> -L (retract) -> -(L+gap) (empty handoff) -> -(2L+gap) (full)
    const gap = Math.max(6, L * 0.25);
    const period = 2 * L + gap;
    const retractEnd = Math.min(0.18, 75 / Math.max(1, duration));
    const drawStart = retractEnd + 0.02;
    const drawEnd = 0.92;
    const easeFn = EASES[ease] ?? EASES.draw;
    const steps = Math.max(24, Math.round(duration / 14));

    el.style.strokeDasharray = `${L.toFixed(2)} ${(L + gap).toFixed(2)}`;
    this.cleanups.push(() => {
      el.style.strokeDasharray = "";
      el.style.strokeDashoffset = "";
    });

    const sampleOffsets = new Set([0, retractEnd, drawStart, drawEnd, 1]);
    for (let i = 1; i < steps; i++) sampleOffsets.add(i / steps);
    const sorted = [...sampleOffsets].sort((a, b) => a - b);

    const frames = sorted.map((u) => {
      let off;
      if (u <= retractEnd) {
        const k = retractEnd > 0 ? u / retractEnd : 1;
        off = -L * EASES.out(k);
      } else if (u < drawStart) {
        const k = (u - retractEnd) / (drawStart - retractEnd);
        off = -L - gap * k;
      } else if (u <= drawEnd) {
        const k = (u - drawStart) / (drawEnd - drawStart);
        off = -(L + gap) - L * easeFn(k);
      } else {
        off = -period;
      }
      return { offset: u, strokeDashoffset: `${off.toFixed(2)}` };
    });

    return this.waapi(el, frames, { duration, delay, easing: "linear", fill: "both" });
  }

  /** Register a deterministic clock-driven SVG morph callback. */
  morph({ duration = this.story.duration, delay = 0, onUpdate }) {
    const dur = Math.max(1, duration || 1);
    if (delay + dur > this.duration) this.duration = delay + dur;
    const entry = { duration: dur, delay, onUpdate };
    this.morphs.push(entry);
    return entry;
  }

  /** Synchronously render all WAAPI effects and SVG morphs at exact story time `ms`. */
  renderAt(ms) {
    const t = Math.max(0, Math.min(this.duration, ms));
    this.currentTime = t;
    for (const anim of this.waapis) {
      try {
        anim.currentTime = t;
      } catch {}
    }
    for (const m of this.morphs) {
      const local = Math.max(0, Math.min(m.duration, t - m.delay));
      m.onUpdate(clamp01(local / m.duration), local);
    }
    for (const cb of this.timeListeners) cb(t, this.duration, this.state);
  }

  onTime(cb) {
    this.timeListeners.push(cb);
  }

  onHeld(cb) {
    this.heldCallbacks.push(cb);
  }

  _effectiveRate() {
    return this.direction < 0 ? -this.baseRate * ICON_FX_LEAVE_RATE : this.baseRate;
  }

  _schedule() {
    if (this._rafId !== null) return;
    this._anchorTime = this.currentTime;
    this._anchorTs = null;
    this._rafId = requestAnimationFrame(this._tick);
  }

  _stopLoop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._anchorTs = null;
  }

  _tick(ts) {
    this._rafId = null;
    if (this.state !== "running" && this.state !== "reversing") return;
    if (this._anchorTs === null) {
      this._anchorTs = ts;
      this._anchorTime = this.currentTime;
    }
    const nextT = this._anchorTime + (ts - this._anchorTs) * this._effectiveRate();

    if (this.direction === 1) {
      if (nextT >= this.duration) {
        this.renderAt(this.duration);
        if (this.holds) {
          this.state = "held";
          for (const cb of this.timeListeners) cb(this.currentTime, this.duration, this.state);
          for (const cb of this.heldCallbacks) cb();
          return;
        }
        this._restoreRest("finished");
        return;
      }
      this.renderAt(nextT);
    } else {
      if (nextT <= 0) {
        this.renderAt(0);
        this._restoreRest("finished");
        return;
      }
      this.renderAt(nextT);
    }

    this._rafId = requestAnimationFrame(this._tick);
  }

  start() {
    this.direction = 1;
    this.state = "running";
    this.renderAt(0);
    this._schedule();
  }

  pause() {
    if (this.state === "running" || this.state === "reversing") {
      this._stopLoop();
      this.state = "paused";
      for (const cb of this.timeListeners) cb(this.currentTime, this.duration, this.state);
    }
  }

  resume() {
    if (this.state === "paused" || this.state === "seeking") {
      this.state = this.direction < 0 ? "reversing" : "running";
      this._schedule();
    }
  }

  /** Pause and seek every WAAPI track and SVG morph deterministically to `ms`. */
  seek(ms) {
    this._stopLoop();
    this.state = "seeking";
    this.renderAt(ms);
  }

  /** Smoothly resume forward from the current playhead on mid-reverse re-hover (fixes P1.1). */
  resumeForward() {
    if (!this.holds) return;
    if (this.state === "reversing" || this.state === "paused" || this.state === "seeking") {
      this._stopLoop();
      this.direction = 1;
      this.state = "running";
      this._schedule();
    }
  }

  /** Reverse a held story from its exact current time at `1.4x` speed back to exact rest. */
  release({ force = false } = {}) {
    if (!this.holds || this.state === "reversing" || this.state === "finished" || this.state === "cancelled") {
      return;
    }
    if (!force && (this.state === "seeking" || this.state === "paused")) {
      return;
    }
    if (prefersReducedMotion()) {
      this._restoreRest("finished");
      return;
    }
    this._stopLoop();
    this.direction = -1;
    this.state = "reversing";
    if (this.currentTime <= 0) {
      this._restoreRest("finished");
      return;
    }
    this._schedule();
  }

  setRate(rate) {
    this.baseRate = Math.max(0.05, rate);
    if (this.state === "running" || this.state === "reversing") {
      this._anchorTime = this.currentTime;
      this._anchorTs = null;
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
    this._stopLoop();
    this.state = finalState;
    for (const anim of this.waapis) {
      try {
        anim.cancel();
      } catch {}
    }
    for (const fn of this.cleanups) fn();
    if (this.slot.contains(this.stageSvg)) {
      this.slot.replaceChildren(this.originalSvg);
    }
    for (const cb of this.doneCallbacks) cb(finalState);
  }
}

/**
 * Manages icon playback on a container of tiles (`[data-fx-host]`).
 * Supports hover intent (50 ms), smooth mid-reverse re-entry, deterministic `seekSlot(slot, ms)`,
 * live playback rate updates, binding disposal, and live reduced-motion updates.
 */
export class IconMotionPlayer {
  constructor(storiesByName) {
    this.stories = storiesByName;
    this.playbackRate = 1;
    this.activeRuns = new WeakMap();
    this._activeSlotSet = new Set();
    this.intentTimers = new WeakMap();
    this.clickHoldTimers = new WeakMap();
    this._hoveredHosts = new WeakSet();

    if (typeof window !== "undefined" && window.matchMedia) {
      this._rmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this._onRmChange = (e) => {
        if (e.matches) this.stopAll();
      };
      this._rmQuery.addEventListener?.("change", this._onRmChange);
    }
  }

  setPlaybackRate(rate) {
    this.playbackRate = Math.max(0.05, rate);
    for (const slot of this._activeSlotSet) {
      const run = this.activeRuns.get(slot);
      if (run) run.setRate(this.playbackRate);
    }
  }

  stopAll() {
    for (const slot of [...this._activeSlotSet]) this.stopSlot(slot);
  }

  bindHost(host, slot, iconName) {
    const story = this.stories[iconName];
    if (!story) return () => {};

    const originalSvg = slot.querySelector("svg");
    if (!originalSvg) return () => {};
    slot._oilOriginalSvg = originalSvg;
    slot._oilIconName = iconName;

    const ac = new AbortController();
    const { signal } = ac;

    host.addEventListener(
      "pointerenter",
      (e) => {
        if (e.pointerType === "touch") return;
        this._hoveredHosts.add(host);
        if (prefersReducedMotion()) return;
        window.clearTimeout(this.intentTimers.get(host));
        window.clearTimeout(this.clickHoldTimers.get(host));
        // Bypass fresh 50 ms delay and resume smoothly forward if already reversing (P1.1)
        const existing = this.activeRuns.get(slot);
        if (existing && existing.holds && existing.state === "reversing") {
          existing.resumeForward();
          return;
        }
        const tid = window.setTimeout(() => {
          this.playSlot(slot, { restart: false });
        }, ICON_FX_INTENT_MS);
        this.intentTimers.set(host, tid);
      },
      { signal }
    );

    host.addEventListener(
      "pointerleave",
      () => {
        this._hoveredHosts.delete(host);
        window.clearTimeout(this.intentTimers.get(host));
        const run = this.activeRuns.get(slot);
        if (run && run.holds) run.release();
      },
      { signal }
    );

    return () => {
      ac.abort();
      this._hoveredHosts.delete(host);
      window.clearTimeout(this.intentTimers.get(host));
      window.clearTimeout(this.clickHoldTimers.get(host));
      this.stopSlot(slot);
    };
  }

  playSlot(slot, { restart = true, releaseAfterHold = false, seekMs = null } = {}) {
    if (seekMs === null && prefersReducedMotion()) return null;
    const iconName = slot._oilIconName;
    const originalSvg = slot._oilOriginalSvg;
    const story = this.stories[iconName];
    if (!story || !originalSvg) return null;

    const host = slot.closest?.("[data-fx-host]") || slot;
    window.clearTimeout(this.clickHoldTimers.get(host));

    const existing = this.activeRuns.get(slot);
    if (existing) {
      if (seekMs !== null) {
        existing.seek(seekMs);
        return existing;
      }
      if (!restart) {
        if (existing.holds && existing.state === "reversing") {
          existing.resumeForward();
          return existing;
        }
        if (existing.state === "running" || existing.state === "held") {
          return existing;
        }
      }
      existing.cancel();
    }

    const run = new StoryRun(slot, originalSvg, story, this.playbackRate);
    this.activeRuns.set(slot, run);
    this._activeSlotSet.add(slot);
    // Register cleanup BEFORE invoking story.animate() so failed init never leaks state (P2.6)
    run.onDone(() => {
      window.clearTimeout(this.clickHoldTimers.get(host));
      if (this.activeRuns.get(slot) === run) {
        this.activeRuns.delete(slot);
        this._activeSlotSet.delete(slot);
      }
    });

    if (seekMs === null && releaseAfterHold && run.holds) {
      // Schedule release countdown strictly upon actual arrival in `held` (fixes P1.1 & P2.7)
      run.onHeld(() => {
        window.clearTimeout(this.clickHoldTimers.get(host));
        const tid = window.setTimeout(() => {
          if (
            !this._hoveredHosts.has(host) &&
            this.activeRuns.get(slot) === run &&
            run.state === "held"
          ) {
            run.release();
          }
        }, CLICK_HOLD_AFTER_MS);
        this.clickHoldTimers.set(host, tid);
      });
    }

    try {
      story.animate(run.stageSvg, run);
      if (seekMs !== null) {
        run.seek(seekMs);
      } else {
        run.start();
      }
    } catch (err) {
      console.error(`[icon-motion] Failed to play "${iconName}":`, err);
      run.cancel();
      return null;
    }

    return run;
  }

  seekSlot(slot, ms) {
    const host = slot.closest?.("[data-fx-host]") || slot;
    window.clearTimeout(this.clickHoldTimers.get(host));
    if (ms === null || ms === "rest") {
      this.stopSlot(slot);
      return null;
    }
    return this.playSlot(slot, { restart: false, seekMs: ms });
  }

  stopSlot(slot) {
    const host = slot.closest?.("[data-fx-host]") || slot;
    window.clearTimeout(this.clickHoldTimers.get(host));
    const existing = this.activeRuns.get(slot);
    if (existing) existing.cancel();
    this._activeSlotSet.delete(slot);
  }
}
