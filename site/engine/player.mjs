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
 * - Disposer returned from `bindHost()` and `destroy()` / `dispose()` on `IconMotionPlayer`
 *   (zero listener, observer, timer, or rAF leaks) + shared `IntersectionObserver` offscreen
 *   and `visibilitychange` bitmask pause/resume + live `prefers-reduced-motion` subscription
 */

import { sampleKeyframes, EASES, clamp01 } from "./physics.mjs";

export const ICON_FX_INTENT_MS = 50;
export const ICON_FX_LEAVE_RATE = 1.4;
const CLICK_HOLD_AFTER_MS = 500;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const PAUSE_OFFSCREEN = 2;
const PAUSE_HIDDEN = 4;

function replaceSvgNode(slot, oldNode, newNode) {
  if (!oldNode || !newNode) return;
  if (typeof oldNode.replaceWith === "function") {
    oldNode.replaceWith(newNode);
    return;
  }
  if (oldNode.parentNode && typeof oldNode.parentNode.replaceChild === "function") {
    oldNode.parentNode.replaceChild(newNode, oldNode);
    return;
  }
  if (
    slot &&
    typeof slot.replaceChild === "function" &&
    typeof slot.contains === "function" &&
    slot.contains(oldNode)
  ) {
    slot.replaceChild(newNode, oldNode);
    return;
  }
  if (slot && typeof slot.replaceChildren === "function") {
    slot.replaceChildren(newNode);
  }
}

function isSlotConnected(slot) {
  return Boolean(slot) && slot.isConnected !== false;
}

function requestFrame(cb) {
  if (typeof globalThis.requestAnimationFrame === "function") {
    return globalThis.requestAnimationFrame(cb);
  }
  if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
    return window.requestAnimationFrame(cb);
  }
  return null;
}

function cancelFrame(id) {
  if (id == null) return;
  if (typeof globalThis.cancelAnimationFrame === "function") {
    globalThis.cancelAnimationFrame(id);
    return;
  }
  if (typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
    window.cancelAnimationFrame(id);
  }
}

export function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return Boolean(window.matchMedia(REDUCED_MOTION_QUERY)?.matches);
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
    this._restored = false;

    // Clone the original SVG into the slot so rest restoration is a 100% exact swap back.
    this.stageSvg = originalSvg.cloneNode(true);
    if (this.stageSvg.dataset) {
      this.stageSvg.dataset.fxActive = "true";
    } else if (typeof this.stageSvg.setAttribute === "function") {
      this.stageSvg.setAttribute("data-fx-active", "true");
    }
    replaceSvgNode(this.slot, originalSvg, this.stageSvg);
    this._tick = this._tick.bind(this);
  }

  _isTerminal() {
    return this.state === "finished" || this.state === "cancelled";
  }

  /** Animate an SVG element with sampled physics tracks `{ x, y, rotate, opacity }`. */
  track(el, tracks, duration = this.story.duration, opts = {}) {
    if (!el || this._isTerminal()) return null;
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
    if (!el || this._isTerminal()) return null;
    const dur = opts.duration ?? this.story.duration;
    const delay = opts.delay ?? 0;
    if (delay + dur > this.duration) this.duration = delay + dur;
    const anim = el.animate(keyframes, {
      duration: dur,
      delay,
      easing: opts.easing ?? "linear",
      fill: opts.fill ?? "both",
    });
    if (!anim) return null;
    anim.pause();
    anim.currentTime = 0;
    this.waapis.push(anim);
    return anim;
  }

  /**
   * Draw an SVG stroked path smoothly using `getTotalLength()`.
   * - `retract-draw` (default): continuous unwrapped dash cycle `0 -> -L -> -(L+gap) -> -(2L+gap)`
   *   so interpolation crosses the empty gap instead of flashing full stroke through offset 0.
   * - `loop`: continuous 360° circuit preserving >= 78% of the silhouette at every frame.
   * - `appear`: draws added marks cleanly from 0 to full length.
   */
  draw(el, { duration = this.story.duration, delay = 0, mode = "retract-draw", ease = "draw" } = {}) {
    if (!el || typeof el.getTotalLength !== "function" || this._isTerminal()) return null;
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
    if (this._isTerminal()) return null;
    const dur = Math.max(1, duration || 1);
    if (delay + dur > this.duration) this.duration = delay + dur;
    const entry = { duration: dur, delay, onUpdate };
    this.morphs.push(entry);
    return entry;
  }

  /** Synchronously render all WAAPI effects and SVG morphs at exact story time `ms`. */
  renderAt(ms) {
    if (this._isTerminal()) return;
    const t = Math.max(0, Math.min(this.duration, ms));
    this.currentTime = t;
    for (let i = 0; i < this.waapis.length; i++) {
      try {
        this.waapis[i].currentTime = t;
      } catch {}
    }
    const morphs = this.morphs.slice();
    for (let i = 0; i < morphs.length; i++) {
      if (this._isTerminal()) return;
      const m = morphs[i];
      const local = Math.max(0, Math.min(m.duration, t - m.delay));
      m.onUpdate(clamp01(local / m.duration), local);
    }
    const listeners = this.timeListeners.slice();
    for (let i = 0; i < listeners.length; i++) {
      if (this._isTerminal()) return;
      listeners[i](t, this.duration, this.state);
    }
  }

  onTime(cb) {
    if (!this._isTerminal()) this.timeListeners.push(cb);
  }

  onHeld(cb) {
    if (!this._isTerminal()) this.heldCallbacks.push(cb);
  }

  _effectiveRate() {
    return this.direction < 0 ? -this.baseRate * ICON_FX_LEAVE_RATE : this.baseRate;
  }

  _schedule() {
    if (this._rafId !== null) return;
    if (this.state !== "running" && this.state !== "reversing") return;
    if (!isSlotConnected(this.slot)) {
      this._restoreRest("cancelled");
      return;
    }
    this._anchorTime = this.currentTime;
    this._anchorTs = null;
    this._rafId = requestFrame(this._tick);
  }

  _stopLoop() {
    if (this._rafId !== null) {
      cancelFrame(this._rafId);
      this._rafId = null;
    }
    this._anchorTs = null;
  }

  _tick(ts) {
    this._rafId = null;
    if (this.state !== "running" && this.state !== "reversing") return;
    if (!isSlotConnected(this.slot)) {
      this._restoreRest("cancelled");
      return;
    }
    if (this._anchorTs === null) {
      this._anchorTs = ts;
      this._anchorTime = this.currentTime;
    }
    const nextT = this._anchorTime + (ts - this._anchorTs) * this._effectiveRate();

    try {
      if (this.direction === 1) {
        if (nextT >= this.duration) {
          this.renderAt(this.duration);
          if (this.state !== "running") return;
          if (!isSlotConnected(this.slot)) {
            this._restoreRest("cancelled");
            return;
          }
          if (this.holds) {
            this.state = "held";
            const timeCbs = this.timeListeners.slice();
            for (let i = 0; i < timeCbs.length; i++) {
              if (this.state !== "held") return;
              timeCbs[i](this.currentTime, this.duration, this.state);
            }
            const heldCbs = this.heldCallbacks.slice();
            for (let i = 0; i < heldCbs.length; i++) {
              if (this.state !== "held") return;
              heldCbs[i]();
            }
            return;
          }
          this._restoreRest("finished");
          return;
        }
        this.renderAt(nextT);
      } else {
        if (nextT <= 0) {
          this.renderAt(0);
          if (this.state !== "reversing") return;
          this._restoreRest(isSlotConnected(this.slot) ? "finished" : "cancelled");
          return;
        }
        this.renderAt(nextT);
      }
    } catch {
      this._restoreRest("cancelled");
      return;
    }

    if (this.state !== "running" && this.state !== "reversing") return;
    if (!isSlotConnected(this.slot)) {
      this._restoreRest("cancelled");
      return;
    }
    if (this._rafId === null) {
      this._rafId = requestFrame(this._tick);
    }
  }

  start() {
    if (this._isTerminal()) return;
    if (!isSlotConnected(this.slot)) {
      this._restoreRest("cancelled");
      return;
    }
    this.direction = 1;
    this.state = "running";
    this.renderAt(0);
    if (this.state !== "running") return;
    if (!isSlotConnected(this.slot)) {
      this._restoreRest("cancelled");
      return;
    }
    this._schedule();
  }

  pause() {
    if (this.state === "running" || this.state === "reversing") {
      this._stopLoop();
      this.state = "paused";
      const timeCbs = this.timeListeners.slice();
      for (let i = 0; i < timeCbs.length; i++) {
        if (this.state !== "paused") return;
        timeCbs[i](this.currentTime, this.duration, this.state);
      }
    }
  }

  resume() {
    if (this.state === "paused" || this.state === "seeking") {
      if (!isSlotConnected(this.slot)) {
        this._restoreRest("cancelled");
        return;
      }
      this.state = this.direction < 0 ? "reversing" : "running";
      this._anchorTime = this.currentTime;
      this._anchorTs = null;
      this._schedule();
    }
  }

  /** Pause and seek every WAAPI track and SVG morph deterministically to `ms`. */
  seek(ms) {
    if (this._isTerminal()) return;
    this._stopLoop();
    this.state = "seeking";
    this.renderAt(ms);
  }

  /** Smoothly resume forward from the current playhead on mid-reverse re-hover. */
  resumeForward() {
    if (!this.holds || this._isTerminal()) return;
    if (this.state === "reversing" || this.state === "paused" || this.state === "seeking") {
      if (!isSlotConnected(this.slot)) {
        this._restoreRest("cancelled");
        return;
      }
      this._stopLoop();
      this.direction = 1;
      this.state = "running";
      this._schedule();
    }
  }

  /** Reverse a held story from its exact current time at `1.4x` speed back to exact rest. */
  release({ force = false } = {}) {
    if (!this.holds || this.state === "reversing" || this._isTerminal()) {
      return;
    }
    if (!force && (this.state === "seeking" || this.state === "paused")) {
      return;
    }
    if (prefersReducedMotion()) {
      this._restoreRest("finished");
      return;
    }
    if (!isSlotConnected(this.slot)) {
      this._restoreRest("cancelled");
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
    if (!Number.isFinite(rate)) return;
    this.baseRate = Math.max(0.05, rate);
    if (this.state === "running" || this.state === "reversing") {
      this._anchorTime = this.currentTime;
      this._anchorTs = null;
    }
  }

  cancel() {
    if (this._isTerminal()) return;
    this._restoreRest("cancelled");
  }

  onDone(cb) {
    if (!this._isTerminal()) this.doneCallbacks.push(cb);
  }

  _restoreRest(finalState) {
    if (this._restored) return;
    this._restored = true;
    this._stopLoop();
    this.state = finalState;

    const waapis = this.waapis;
    const cleanups = this.cleanups;
    const doneCallbacks = this.doneCallbacks;
    const slot = this.slot;
    const stageSvg = this.stageSvg;
    const originalSvg = this.originalSvg;

    this.waapis = [];
    this.morphs = [];
    this.cleanups = [];
    this.doneCallbacks = [];
    this.heldCallbacks = [];
    this.timeListeners = [];
    this.slot = null;
    this.stageSvg = null;
    this.originalSvg = null;

    for (const anim of waapis) {
      try {
        anim.cancel();
      } catch {}
    }
    for (const fn of cleanups) {
      try {
        fn();
      } catch {}
    }
    if (
      slot &&
      stageSvg &&
      originalSvg &&
      typeof slot.contains === "function" &&
      slot.contains(stageSvg)
    ) {
      replaceSvgNode(slot, stageSvg, originalSvg);
    }
    for (const cb of doneCallbacks) {
      try {
        cb(finalState);
      } catch {}
    }
  }
}

/**
 * Manages icon playback on a container of tiles (`[data-fx-host]`).
 * Supports hover intent (50 ms), smooth mid-reverse re-entry, deterministic `seekSlot(slot, ms)`,
 * live playback rate updates, binding disposal, shared offscreen/visibility pause/stop,
 * live reduced-motion updates, and full `destroy()` / `dispose()` teardown.
 */
export class IconMotionPlayer {
  constructor(storiesByName, options = {}) {
    this.stories = storiesByName;
    this.playbackRate = 1;
    this.offscreenPolicy = options?.offscreenPolicy === "stop" ? "stop" : "pause";
    this.hiddenPolicy = options?.hiddenPolicy === "stop" ? "stop" : "pause";
    this._observerOptions = options?.observerOptions;

    this.activeRuns = new WeakMap();
    this._activeSlotSet = new Set();
    this.intentTimers = new Map();
    this.clickHoldTimers = new Map();
    this._hoveredHosts = new Set();
    this._bindings = new Map();
    this._unboundPaused = new WeakSet();

    this._globalPauseMask = 0;
    this._globalsAttached = false;
    this._destroyed = false;
    this._rmQuery = null;
    this._onRmChange = null;
    this._rmUsesLegacy = false;
    this._onVisibilityChange = null;
    this._observer = null;
  }

  _isReducedMotion() {
    if (this._rmQuery) return Boolean(this._rmQuery.matches);
    return prefersReducedMotion();
  }

  _getPauseMask(binding) {
    const hiddenBit =
      !this._globalsAttached && typeof document !== "undefined" && document.hidden === true
        ? PAUSE_HIDDEN
        : 0;
    return this._globalPauseMask | hiddenBit | (binding ? binding.pauseMask : 0);
  }

  _clearIntentTimer(slot) {
    if (!this.intentTimers.has(slot)) return;
    clearTimeout(this.intentTimers.get(slot));
    this.intentTimers.delete(slot);
  }

  _clearClickHoldTimer(slot) {
    if (!this.clickHoldTimers.has(slot)) return;
    clearTimeout(this.clickHoldTimers.get(slot));
    this.clickHoldTimers.delete(slot);
  }

  _scheduleClickHold(slot, run, binding) {
    this._clearClickHoldTimer(slot);
    const tid = setTimeout(() => {
      if (this.clickHoldTimers.get(slot) === tid) {
        this.clickHoldTimers.delete(slot);
      }
      const hovered = binding ? binding.hovered : false;
      if (
        !this._destroyed &&
        !hovered &&
        this.activeRuns.get(slot) === run &&
        run.state === "held" &&
        this._getPauseMask(binding) === 0
      ) {
        run.release();
      }
    }, CLICK_HOLD_AFTER_MS);
    this.clickHoldTimers.set(slot, tid);
  }

  _applyPause(slot, binding, policy) {
    this._clearIntentTimer(slot);
    this._clearClickHoldTimer(slot);
    const run = this.activeRuns.get(slot);
    if (!run) return;
    if (policy === "stop") {
      this.stopSlot(slot);
      return;
    }
    if (run.state === "running" || run.state === "reversing") {
      run.pause();
      if (run.state === "paused") {
        if (binding) binding.pausedByMask = true;
        else this._unboundPaused.add(slot);
      }
    }
  }

  _applyResume(slot, binding) {
    if (this._destroyed || this._getPauseMask(binding) !== 0 || this._isReducedMotion()) return;
    const run = this.activeRuns.get(slot);
    if (!run) return;
    if (binding && binding.pausedByMask && run.state === "paused") {
      binding.pausedByMask = false;
      run.resume();
    } else if (!binding && this._unboundPaused.has(slot) && run.state === "paused") {
      this._unboundPaused.delete(slot);
      run.resume();
    } else if (
      binding &&
      run.state === "held" &&
      binding.releaseAfterHold &&
      !binding.hovered &&
      !this.clickHoldTimers.has(slot)
    ) {
      this._scheduleClickHold(slot, run, binding);
    }
  }

  _attachGlobals() {
    if (this._globalsAttached || this._destroyed) return;
    this._globalsAttached = true;

    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      this._rmQuery = window.matchMedia(REDUCED_MOTION_QUERY) || null;
      if (this._rmQuery) {
        this._onRmChange = (e) => {
          const matches =
            typeof e?.matches === "boolean" ? e.matches : Boolean(this._rmQuery?.matches);
          if (matches) this.stopAll();
        };
        if (typeof this._rmQuery.addEventListener === "function") {
          this._rmQuery.addEventListener("change", this._onRmChange);
          this._rmUsesLegacy = false;
        } else if (typeof this._rmQuery.addListener === "function") {
          this._rmQuery.addListener(this._onRmChange);
          this._rmUsesLegacy = true;
        }
      }
    }

    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      if (document.hidden === true) {
        this._globalPauseMask |= PAUSE_HIDDEN;
      } else {
        this._globalPauseMask &= ~PAUSE_HIDDEN;
      }
      this._onVisibilityChange = () => {
        if (this._destroyed) return;
        if (document.hidden === true) {
          if (!(this._globalPauseMask & PAUSE_HIDDEN)) {
            this._globalPauseMask |= PAUSE_HIDDEN;
            const slots = new Set([...this._bindings.keys(), ...this._activeSlotSet]);
            for (const slot of slots) {
              this._applyPause(slot, this._bindings.get(slot) || null, this.hiddenPolicy);
            }
          }
        } else if (this._globalPauseMask & PAUSE_HIDDEN) {
          this._globalPauseMask &= ~PAUSE_HIDDEN;
          const slots = new Set([...this._bindings.keys(), ...this._activeSlotSet]);
          for (const slot of slots) {
            this._applyResume(slot, this._bindings.get(slot) || null);
          }
        }
      };
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }

    if (typeof IntersectionObserver === "function") {
      this._observer = new IntersectionObserver((entries) => {
        if (this._destroyed || !Array.isArray(entries)) return;
        for (const entry of entries) {
          const binding = this._bindings.get(entry.target);
          if (!binding) continue;
          if (entry.isIntersecting === false) {
            if (!(binding.pauseMask & PAUSE_OFFSCREEN)) {
              binding.pauseMask |= PAUSE_OFFSCREEN;
              this._applyPause(binding.slot, binding, this.offscreenPolicy);
            }
          } else if (entry.isIntersecting === true) {
            if (binding.pauseMask & PAUSE_OFFSCREEN) {
              binding.pauseMask &= ~PAUSE_OFFSCREEN;
              this._applyResume(binding.slot, binding);
            }
          }
        }
      }, this._observerOptions);
    }
  }

  _detachGlobals() {
    if (!this._globalsAttached) return;
    this._globalsAttached = false;

    if (this._rmQuery && this._onRmChange) {
      if (this._rmUsesLegacy) {
        this._rmQuery.removeListener?.(this._onRmChange);
      } else {
        this._rmQuery.removeEventListener?.("change", this._onRmChange);
      }
    }
    this._rmQuery = null;
    this._onRmChange = null;
    this._rmUsesLegacy = false;

    if (
      this._onVisibilityChange &&
      typeof document !== "undefined" &&
      typeof document.removeEventListener === "function"
    ) {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
    this._onVisibilityChange = null;
    this._globalPauseMask &= ~PAUSE_HIDDEN;

    if (this._observer) {
      for (const binding of this._bindings.values()) {
        if (binding.observed) {
          this._observer.unobserve(binding.slot);
          binding.observed = false;
        }
      }
      this._observer.disconnect();
    }
    this._observer = null;
  }

  _maybeDetachGlobals() {
    if (this._bindings.size === 0 && this._activeSlotSet.size === 0) {
      this._detachGlobals();
    }
  }

  setPlaybackRate(rate) {
    if (!Number.isFinite(rate)) return;
    this.playbackRate = Math.max(0.05, rate);
    for (const slot of this._activeSlotSet) {
      const run = this.activeRuns.get(slot);
      if (run) run.setRate(this.playbackRate);
    }
  }

  stopAll() {
    for (const tid of this.intentTimers.values()) clearTimeout(tid);
    this.intentTimers.clear();
    for (const tid of this.clickHoldTimers.values()) clearTimeout(tid);
    this.clickHoldTimers.clear();
    for (const slot of [...this._activeSlotSet]) this.stopSlot(slot);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    for (const binding of [...this._bindings.values()]) {
      binding.dispose();
    }
    this._bindings.clear();
    this.stopAll();
    this._hoveredHosts.clear();
    this._detachGlobals();
    this._globalPauseMask = 0;
  }

  dispose() {
    this.destroy();
  }

  bindHost(host, slot, iconName) {
    if (this._destroyed || !host || !slot) return () => {};
    const story = this.stories?.[iconName];
    if (!story) return () => {};

    const previous = this._bindings.get(slot);
    if (previous) {
      previous.dispose();
    }

    const originalSvg = slot.querySelector("svg");
    if (!originalSvg) return () => {};
    slot._oilOriginalSvg = originalSvg;
    slot._oilIconName = iconName;

    const ac = new AbortController();
    const { signal } = ac;

    let bindingDisposed = false;
    const binding = {
      host,
      slot,
      iconName,
      originalSvg,
      hovered: false,
      pauseMask: 0,
      pausedByMask: false,
      releaseAfterHold: false,
      observed: false,
      dispose: null,
    };

    const handleLeave = () => {
      binding.hovered = false;
      this._hoveredHosts.delete(host);
      this._clearIntentTimer(slot);
      this._clearClickHoldTimer(slot);
      const run = this.activeRuns.get(slot);
      if (run && run.holds) {
        if (this._getPauseMask(binding) !== 0) {
          this.stopSlot(slot);
        } else {
          run.release();
        }
      }
    };

    host.addEventListener(
      "pointerenter",
      (e) => {
        if (this._destroyed || e?.pointerType === "touch") return;
        binding.hovered = true;
        this._hoveredHosts.add(host);
        this._clearIntentTimer(slot);
        this._clearClickHoldTimer(slot);
        if (this._isReducedMotion() || this._getPauseMask(binding) !== 0) return;

        // Bypass fresh 50 ms delay and resume smoothly forward if already reversing
        const existing = this.activeRuns.get(slot);
        if (existing && existing.holds && existing.state === "reversing") {
          existing.resumeForward();
          return;
        }
        const tid = setTimeout(() => {
          if (this.intentTimers.get(slot) === tid) {
            this.intentTimers.delete(slot);
          }
          if (
            this._destroyed ||
            bindingDisposed ||
            !binding.hovered ||
            this._isReducedMotion() ||
            this._getPauseMask(binding) !== 0
          ) {
            return;
          }
          this.playSlot(slot, { restart: false });
        }, ICON_FX_INTENT_MS);
        this.intentTimers.set(slot, tid);
      },
      { signal }
    );

    host.addEventListener("pointerleave", handleLeave, { signal });
    host.addEventListener("pointercancel", handleLeave, { signal });
    host.addEventListener("blur", handleLeave, { signal });

    const disposeBinding = () => {
      if (bindingDisposed) return;
      bindingDisposed = true;
      ac.abort();
      binding.hovered = false;
      this._hoveredHosts.delete(host);
      this.stopSlot(slot);
      if (this._bindings.get(slot) === binding) {
        this._bindings.delete(slot);
      }
      if (this._observer && binding.observed) {
        this._observer.unobserve(slot);
        binding.observed = false;
      }
      if (slot._oilOriginalSvg === originalSvg) {
        delete slot._oilOriginalSvg;
      }
      if (slot._oilIconName === iconName) {
        delete slot._oilIconName;
      }
      this._maybeDetachGlobals();
    };
    binding.dispose = disposeBinding;

    this._bindings.set(slot, binding);
    this._attachGlobals();
    if (this._observer) {
      this._observer.observe(slot);
      binding.observed = true;
    }

    return disposeBinding;
  }

  playSlot(slot, { restart = true, releaseAfterHold = false, seekMs = null } = {}) {
    if (this._destroyed || !slot) return null;
    const isSeek = seekMs !== null;
    if (!isSeek && this._isReducedMotion()) return null;

    const binding = this._bindings.get(slot) || null;
    const iconName = binding ? binding.iconName : slot._oilIconName;
    const originalSvg = binding ? binding.originalSvg : slot._oilOriginalSvg;
    const story = this.stories?.[iconName];
    if (!story || !originalSvg) return null;

    this._clearIntentTimer(slot);
    this._clearClickHoldTimer(slot);

    if (!isSeek && this._getPauseMask(binding) !== 0) return null;
    if (!isSeek && !isSlotConnected(slot)) return null;

    const existing = this.activeRuns.get(slot);
    if (existing) {
      if (isSeek) {
        existing.seek(seekMs);
        if (binding) binding.pausedByMask = false;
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
    this._attachGlobals();
    if (binding) {
      binding.pausedByMask = false;
      binding.releaseAfterHold = Boolean(!isSeek && releaseAfterHold && run.holds);
    }

    // Register cleanup BEFORE invoking story.animate() so failed init never leaks state
    run.onDone(() => {
      if (this.activeRuns.get(slot) === run) {
        this._clearClickHoldTimer(slot);
        this.activeRuns.delete(slot);
        this._activeSlotSet.delete(slot);
        this._unboundPaused.delete(slot);
        if (binding) {
          binding.pausedByMask = false;
          binding.releaseAfterHold = false;
        }
        this._maybeDetachGlobals();
      }
    });

    if (!isSeek && releaseAfterHold && run.holds) {
      // Schedule release countdown strictly upon actual arrival in `held`
      run.onHeld(() => {
        if (this._destroyed || this.activeRuns.get(slot) !== run) return;
        if (this._getPauseMask(binding) !== 0) return;
        this._scheduleClickHold(slot, run, binding);
      });
    }

    try {
      story.animate(run.stageSvg, run);
      if (isSeek) {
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
    if (this._destroyed || !slot) return null;
    this._clearIntentTimer(slot);
    this._clearClickHoldTimer(slot);
    if (ms === null || ms === "rest") {
      this.stopSlot(slot);
      return null;
    }
    return this.playSlot(slot, { restart: false, seekMs: ms });
  }

  stopSlot(slot) {
    if (!slot) return;
    this._clearIntentTimer(slot);
    this._clearClickHoldTimer(slot);
    const binding = this._bindings.get(slot);
    if (binding) {
      binding.pausedByMask = false;
      binding.releaseAfterHold = false;
    }
    const existing = this.activeRuns.get(slot);
    if (existing) existing.cancel();
    this._activeSlotSet.delete(slot);
    this._unboundPaused.delete(slot);
    this._maybeDetachGlobals();
  }
}
