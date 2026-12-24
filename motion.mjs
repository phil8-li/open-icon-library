/**
 * Standalone, zero-dependency, on-demand icon motion runtime for
 * `@phil8-li/open-icon-library`.
 *
 * Guarantees:
 * - Zero top-level side effects (safe to import in SSR / Node without DOM globals).
 * - Zero imports from React, icon drawings, stroke helpers, or site engine modules.
 * - Default-static bindings: `bind()` performs no DOM mutation, SVG cloning,
 *   timers, rAFs, or `loadStory()` calls until an icon is actually triggered.
 * - Lazy reference-counted global resources (`matchMedia`, `visibilitychange`,
 *   and one shared `IntersectionObserver`) attached only while `bindings.size > 0`
 *   and torn down automatically when empty or disposed.
 * - Single authoritative clock (`MotionStoryRun`) with pause-reason bitmasking
 *   (`MANUAL`, `OFFSCREEN`, `HIDDEN`), zero time jump on resume, zombie-rAF
 *   prevention, and monotonic epoch cancellation for async `loadStory()`.
 * - The host keeps its nodes: a story moves a copy that stands beside the host's
 *   `<svg>`. The host's node is hidden, never removed, moved, or re-inserted.
 * - Every load, story, or placement failure reaches `onError`, or one `console.warn`.
 */

const PHYSICS_STEP_MS = 10;
const DEFAULT_DURATION_MS = 600;
const DEFAULT_INTENT_MS = 50;
const DEFAULT_CLICK_HOLD_MS = 500;
const DEFAULT_LEAVE_RATE = 1.4;
const MAX_WARNINGS = 50;
const MIN_RATE = 0.05;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const PAUSE_MANUAL = 1;
const PAUSE_OFFSCREEN = 2;
const PAUSE_HIDDEN = 4;

const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);

const smooth = (u) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};

const springEase = (u) => {
  const v = clamp01(u);
  const z = 0.5;
  const w = 9;
  const wd = w * Math.sqrt(1 - z * z);
  const s =
    1 -
    Math.exp(-z * w * v) *
      (Math.cos(wd * v) + ((z * w) / wd) * Math.sin(wd * v));
  return s + (1 - s) * smooth((v - 0.75) / 0.25);
};

const EASES = {
  linear: clamp01,
  out: (u) => 1 - (1 - clamp01(u)) ** 3,
  inOut: (u) => (1 - Math.cos(Math.PI * clamp01(u))) / 2,
  soft: (u) => {
    const v = clamp01(u);
    return 0.5 * ((1 - Math.cos(Math.PI * v)) / 2) + 0.5 * (1 - (1 - v) ** 2);
  },
  spring: springEase,
  draw: (u) => 1 - (1 - clamp01(u)) ** 2,
};

const ZERO = () => 0;

const cssNum = (v) => {
  const r = Math.round(v * 1000) / 1000;
  return r === 0 ? "0" : String(r);
};

function sampleKeyframes(tracks, durationMs, { holds = false, end = null } = {}) {
  const fx = tracks.x ?? ZERO;
  const fy = tracks.y ?? ZERO;
  const fr = tracks.rotate ?? ZERO;
  const fo = tracks.opacity ?? null;
  const steps = Math.max(2, Math.round(durationMs / PHYSICS_STEP_MS));
  const frames = [];
  const holdFrom = holds ? durationMs + 1 : Math.max(0, durationMs - 20);

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * durationMs;
    const isTail = !holds && t >= holdFrom;
    const x = isTail ? (end?.x ?? fx(durationMs)) : fx(t);
    const y = isTail ? (end?.y ?? fy(durationMs)) : fy(t);
    const r = isTail ? (end?.rotate ?? fr(durationMs)) : fr(t);
    const sx = Math.abs(x) < 1e-3 ? 0 : x;
    const sy = Math.abs(y) < 1e-3 ? 0 : y;
    const sr = Math.abs(r) < 1e-3 ? 0 : r;
    const kf = {
      offset: i / steps,
      transform: `translate(${cssNum(sx)}px, ${cssNum(sy)}px) rotate(${cssNum(sr)}deg)`,
    };
    if (fo) {
      kf.opacity = clamp01(isTail ? (end?.opacity ?? fo(durationMs)) : fo(t));
    }
    frames.push(kf);
  }
  return frames;
}

function setTimer(fn, ms) {
  return setTimeout(fn, ms);
}

function clearTimer(id) {
  if (id != null) {
    clearTimeout(id);
  }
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

function removeFromArray(arr, item) {
  const idx = arr.indexOf(item);
  if (idx !== -1) arr.splice(idx, 1);
}

function isValidStory(value) {
  return Boolean(value && typeof value === "object" && typeof value.animate === "function");
}

const ERROR_HELP = {
  "story-load-failed": "did not load. Check its path and the network.",
  "story-invalid": "has no animate(). Check the export, such as module.default.",
  "story-threw": "threw. Check the story and its callbacks.",
  "stage-failed": "has no place. Check that the <svg> has a parent element.",
};

/** @type {WeakMap<Element, MotionStoryRun>} The run of each host `<svg>` and of each copy, across controllers. */
const runsBySvg = new WeakMap();

const ID_REFERENCE = /(^|url\()\s*["']?#([^\s"')]+)/gi;
let copyIds = 0;

/**
 * `url(#a)` and `href="#a"` in the copy can find the `a` inside the hidden original, where
 * gradients, clips and masks do not work. So the parts of the copy that are used get ids of their own.
 * Returns the function that rewrites one value, for what the host writes on its `<svg>` later.
 */
function renameReferencedIds(stage) {
  if (!stage.querySelector?.("[id]")) return (value) => value;
  const nodes = [stage, ...stage.querySelectorAll("*")];
  const root = stage.getRootNode?.();
  // All nodes with one id: Chromium uses the first of them and WebKit the last, so they stay together.
  const byId = new Map();
  for (const node of nodes) {
    if (!byId.has(node.id)) byId.set(node.id, []);
    byId.get(node.id).push(node);
  }
  const names = new Map();
  const rename = (id) => {
    let name = `${id}-fx`;
    while (byId.has(name) || root?.getElementById?.(name)) name = `${id}-fx${++copyIds}`;
    for (const node of byId.get(id)) node.id = name;
    names.set(id, name);
  };
  const rewrite = (value, isHref) =>
    value.replace(ID_REFERENCE, (ref, start, id) => {
      // Without `url(` it is a reference in an `href` only. In a `fill`, `#abc` is a colour.
      if (!byId.has(id) || !(start || isHref)) return ref;
      if (!names.has(id)) rename(id);
      return ref.slice(0, -id.length) + names.get(id);
    });
  for (const node of nodes) {
    for (const attr of node.attributes) {
      const value = rewrite(attr.value, attr.localName === "href");
      if (value === attr.value) continue;
      // A content security policy can block the attribute, but not `cssText`.
      if (attr.localName === "style") node.style.cssText = value;
      else attr.value = value;
    }
  }
  return rewrite;
}

/**
 * Shows `stage` in the place of the host's `<svg>`, as its next sibling, and hides the original.
 * Follows what the host does to its own nodes, and calls `onLost` when the picture is no longer
 * the one that the story moves. Throws with the page unchanged when any step fails.
 */
function placeStage(slot, original, stage, onLost) {
  const parent = original.parentNode;
  if (!parent) throw new Error("The <svg> has no parent node.");
  const { style } = original;
  const read = (name, { style } = original) => [
    style.getPropertyValue(name),
    style.getPropertyPriority(name),
  ];
  const isHidden = () => read("display").join() === "none,important";
  const isPlaced = () => original.parentNode === parent && slot.contains(original);
  const place = () => {
    if (typeof original.after === "function") original.after(stage);
    else parent.insertBefore(stage, original.nextSibling);
  };

  // The host's own style: its text, and its `display` under ours. `hiddenText` is the text with ours
  // in it. Both texts are undefined after the host wrote another property: then the browser's form is right.
  let text;
  let display;
  let hiddenText;
  const hide = () => {
    const now = original.getAttribute("style");
    // An empty text is what is left of ours when the host clears a `display` that it never had.
    if (now || text !== null) text = now;
    display = read("display");
    style.setProperty("display", "none", "important");
    hiddenText = original.getAttribute("style");
  };

  let names = Array.from(style);
  let rewrite = (value) => value;

  // As one text, because a shorthand with var() has no value to copy property by property.
  // Then put back the styles that only the story wrote.
  const followStyle = () => {
    // Our own write, which the observer reports too.
    if (original.getAttribute("style") === hiddenText) return;
    const own = Array.from(stage.style)
      .filter((name) => !names.includes(name))
      .map((name) => [name, ...read(name, stage)]);
    names = Array.from(style);
    stage.style.cssText = rewrite(style.cssText);
    if (isHidden()) hiddenText = text = undefined;
    else hide();
    for (const args of [...own, ["display", ...display]]) stage.style.setProperty(...args);
  };

  // The observer calls this in the microtask after the host's update, so no frame shows two icons
  // or an old one. Without an observer, the clock calls it before each frame.
  const follow = (records = []) => {
    // A copy that somebody removed stays removed: two scripts must not fight over it.
    if (!isPlaced() || !stage.parentNode) return onLost();
    for (const { type, target, attributeName } of records) {
      if (type === "attributes" && target === original) {
        const value = original.getAttribute(attributeName);
        if (attributeName === "style") followStyle();
        else if (value === null) stage.removeAttribute(attributeName);
        else stage.setAttribute(attributeName, rewrite(value));
      } else if (original.contains(target)) {
        // The host drew another picture, and the tracks point at the old parts.
        return onLost();
      }
    }
    if (original.nextSibling !== stage) place();
  };

  const observer = typeof MutationObserver === "function" ? new MutationObserver(follow) : null;

  // A stand-in in a test may lack the methods below. It must fail here, before the page changes, and
  // not in `stop()`, where the original would stay hidden.
  if (!stage.remove && !parent.removeChild) throw new Error("The copy has no remove().");

  /** Stop, remove the copy and give the original its `display` back, unless the host wrote another. */
  const remove = () => {
    observer?.disconnect();
    if (stage.remove) stage.remove();
    else stage.parentNode?.removeChild(stage);
    if (isHidden()) {
      const untouched = original.getAttribute("style") === hiddenText;
      style.setProperty("display", ...display);
      // The browser writes the text in its own form, and leaves an empty attribute behind.
      if (untouched && text && original.getAttribute("style") !== text) {
        original.setAttribute?.("style", text);
      }
    }
    if (text === null && original.getAttribute("style") === "") original.removeAttribute?.("style");
  };

  hide();
  try {
    place();
    isPlaced(); // Finds a missing `contains()` now, and not in the next frame.
    observer?.observe(original, {
      attributes: true,
      childList: true,
      characterData: true,
      subtree: true,
    });
    // The whole slot, because the host can move an element between the slot and the <svg>.
    observer?.observe(slot, { childList: true, subtree: true });
  } catch (error) {
    remove();
    throw error;
  }

  return {
    isPlaced,
    follow,
    remove,
    observed: Boolean(observer),
    renameIds() {
      rewrite = renameReferencedIds(stage);
    },
  };
}

function isSlotConnected(slot) {
  return Boolean(slot) && slot.isConnected !== false;
}

/**
 * Returns `true` when the user has enabled reduced motion.
 * Safe to call during SSR / in Node environments without `window`.
 */
export function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return Boolean(window.matchMedia(REDUCED_MOTION_QUERY)?.matches);
}

/**
 * Single authoritative story clock driving paused WAAPI animations and SVG
 * morph callbacks in exact lockstep.
 */
export class MotionStoryRun {
  constructor(slot, originalSvg, story, playbackRate = 1, options = {}) {
    this.slot = slot;
    this.originalSvg = originalSvg;
    this.story = story;
    this.duration = Math.max(
      1,
      Number.isFinite(story?.duration) && story.duration > 0
        ? story.duration
        : DEFAULT_DURATION_MS
    );
    this.baseRate = Math.max(
      MIN_RATE,
      Number.isFinite(playbackRate) ? playbackRate : 1
    );
    this.leaveRate = Math.max(
      MIN_RATE,
      Number.isFinite(options?.leaveRate) ? options.leaveRate : DEFAULT_LEAVE_RATE
    );
    this.holds = Boolean(story?.holds);
    this._respectReducedMotion = options?.respectReducedMotion !== false;
    this._isReducedMotionFn =
      typeof options?.isReducedMotion === "function" ? options.isReducedMotion : null;
    this._report = options?.report ?? (() => {});

    this.waapis = [];
    this.morphs = [];
    this.cleanups = [];
    this.doneCallbacks = [];
    this.heldCallbacks = [];
    this.timeListeners = [];

    this.state = "idle";
    this.direction = 1;
    this.currentTime = 0;
    this._anchorTime = 0;
    this._anchorTs = null;
    this._rafId = null;
    this._restored = false;
    this._idsRenamed = false;
    this._tick = this._tick.bind(this);

    runsBySvg.get(originalSvg)?.cancel();
    // Two copies of one icon would push each other away from its side without end.
    if (runsBySvg.has(originalSvg)) throw new Error("A callback started another story here.");
    this.stageSvg = originalSvg.cloneNode(true);
    if (this.stageSvg.dataset) {
      this.stageSvg.dataset.fxActive = "true";
    } else if (typeof this.stageSvg.setAttribute === "function") {
      this.stageSvg.setAttribute("data-fx-active", "true");
    }
    this._stage = placeStage(slot, originalSvg, this.stageSvg, () => this.cancel());
    runsBySvg.set(originalSvg, this);
    runsBySvg.set(this.stageSvg, this);
  }

  _isTerminal() {
    return this.state === "finished" || this.state === "cancelled";
  }

  _shouldReduceMotion() {
    if (!this._respectReducedMotion) return false;
    return this._isReducedMotionFn ? Boolean(this._isReducedMotionFn()) : prefersReducedMotion();
  }

  /** Animate an SVG element with sampled `{ x, y, rotate, opacity }` tracks. */
  track(el, tracks, duration = this.story?.duration, opts = {}) {
    if (!el || !tracks || this._isTerminal()) return null;
    const dur = Math.max(1, Number.isFinite(duration) && duration > 0 ? duration : this.duration);
    const keyframes = sampleKeyframes(tracks, dur, {
      holds: this.holds,
      end: opts.end ?? null,
    });
    return this.waapi(el, keyframes, {
      duration: dur,
      delay: opts.delay ?? 0,
      easing: "linear",
      fill: "both",
    });
  }

  /** Register a paused WAAPI animation driven strictly by this run's clock. */
  waapi(el, keyframes, opts = {}) {
    if (!el || typeof el.animate !== "function" || this._isTerminal()) return null;
    const dur = opts.duration ?? this.story?.duration ?? this.duration;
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

  /** Draw a stroked SVG path using `getTotalLength()`. */
  draw(
    el,
    { duration = this.story?.duration, delay = 0, mode = "retract-draw", ease = "draw" } = {}
  ) {
    if (!el || typeof el.getTotalLength !== "function" || this._isTerminal()) return null;
    const L = el.getTotalLength();
    if (!L || !Number.isFinite(L)) return null;
    const dur = Math.max(1, Number.isFinite(duration) && duration > 0 ? duration : this.duration);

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
        duration: dur,
        delay,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both",
      });
    }

    if (mode === "loop") {
      const gap = L * 0.22;
      const easeFn = EASES.soft;
      const steps = Math.max(24, Math.round(dur / 16));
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
      return this.waapi(el, frames, { duration: dur, delay, easing: "linear", fill: "both" });
    }

    const gap = Math.max(6, L * 0.25);
    const period = 2 * L + gap;
    const retractEnd = Math.min(0.18, 75 / dur);
    const drawStart = retractEnd + 0.02;
    const drawEnd = 0.92;
    const easeFn =
      typeof ease === "function" ? (u) => ease(clamp01(u)) : EASES[ease] ?? EASES.draw;
    const steps = Math.max(24, Math.round(dur / 14));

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

    return this.waapi(el, frames, { duration: dur, delay, easing: "linear", fill: "both" });
  }

  /** Register a deterministic clock-driven SVG morph callback. */
  morph({ duration = this.story?.duration, delay = 0, onUpdate } = {}) {
    if (typeof onUpdate !== "function" || this._isTerminal()) return null;
    const dur = Math.max(1, Number.isFinite(duration) && duration > 0 ? duration : 1);
    if (delay + dur > this.duration) this.duration = delay + dur;
    const entry = { duration: dur, delay, onUpdate };
    this.morphs.push(entry);
    return entry;
  }

  /** Synchronously render all WAAPI effects and SVG morphs at exact story time `ms`. */
  renderAt(ms) {
    if (this._isTerminal()) return;
    if (!this._idsRenamed) {
      // Not in the constructor: a story may look up its parts by id while it sets up.
      this._idsRenamed = true;
      this._stage.renameIds();
    }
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
    if (typeof cb !== "function" || this._isTerminal()) return () => {};
    this.timeListeners.push(cb);
    return () => removeFromArray(this.timeListeners, cb);
  }

  onHeld(cb) {
    if (typeof cb !== "function" || this._isTerminal()) return () => {};
    this.heldCallbacks.push(cb);
    return () => removeFromArray(this.heldCallbacks, cb);
  }

  onDone(cb) {
    if (typeof cb !== "function" || this._isTerminal()) return () => {};
    this.doneCallbacks.push(cb);
    return () => removeFromArray(this.doneCallbacks, cb);
  }

  _effectiveRate() {
    return this.direction < 0 ? -this.baseRate * this.leaveRate : this.baseRate;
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
    if (!this._stage.observed) this._stage.follow();
    if (this._isTerminal()) return;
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
    } catch (error) {
      this._restoreRest("cancelled");
      this._report("story-threw", error);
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

  /** Reverse a held story from its exact current time back to exact rest. */
  release({ force = false } = {}) {
    if (!this.holds || this.state === "reversing" || this._isTerminal()) {
      return;
    }
    if (!force && (this.state === "seeking" || this.state === "paused")) {
      return;
    }
    if (this._shouldReduceMotion()) {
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
    this.baseRate = Math.max(MIN_RATE, rate);
    if (this.state === "running" || this.state === "reversing") {
      this._anchorTime = this.currentTime;
      this._anchorTs = null;
    }
  }

  cancel() {
    if (this._isTerminal()) return;
    this._restoreRest("cancelled");
  }

  _restoreRest(finalState) {
    if (this._restored) return;
    this._restored = true;
    this._stopLoop();
    this.state = finalState;

    const waapis = this.waapis;
    const cleanups = this.cleanups;
    const doneCallbacks = this.doneCallbacks;
    const { originalSvg, stageSvg } = this;
    const errors = [];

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
      } catch (error) {
        errors.push(error);
      }
    }
    this._stage.remove();
    runsBySvg.delete(originalSvg);
    runsBySvg.delete(stageSvg);
    for (const cb of doneCallbacks) {
      try {
        cb(finalState);
      } catch (error) {
        errors.push(error);
      }
    }
    // Last, because the handler may start another story in this slot.
    for (const error of errors) this._report("story-threw", error);
  }
}

/**
 * Creates a lifecycle-safe, on-demand icon motion controller.
 * All global listeners and the shared `IntersectionObserver` are attached lazily
 * only while at least one binding is active and torn down automatically when empty.
 */
export function createMotionController(options = {}) {
  const {
    stories,
    loadStory,
    playbackRate: initialRate = 1,
    intentMs: defaultIntentMs = DEFAULT_INTENT_MS,
    clickHoldMs: defaultClickHoldMs = DEFAULT_CLICK_HOLD_MS,
    offscreenPolicy = "pause",
    hiddenPolicy = "pause",
    respectReducedMotion = true,
    observerOptions,
    onError,
  } = options ?? {};

  const storyMap = new Map();
  if (stories instanceof Map) {
    for (const [name, story] of stories.entries()) {
      if (typeof name === "string" && name && isValidStory(story)) {
        storyMap.set(name, story);
      }
    }
  } else if (stories && typeof stories === "object") {
    for (const [name, story] of Object.entries(stories)) {
      if (name && isValidStory(story)) {
        storyMap.set(name, story);
      }
    }
  }

  const baseIntentMs = Number.isFinite(defaultIntentMs) ? Math.max(0, defaultIntentMs) : DEFAULT_INTENT_MS;
  const baseClickHoldMs = Number.isFinite(defaultClickHoldMs)
    ? Math.max(0, defaultClickHoldMs)
    : DEFAULT_CLICK_HOLD_MS;

  let playbackRate = Math.max(MIN_RATE, Number.isFinite(initialRate) ? initialRate : 1);
  let disposed = false;
  let globalAttached = false;
  let globalPauseMask = 0;

  /** @type {Map<Element, any>} */
  const bindings = new Map();
  /** @type {Set<any>} Bindings with an active run, pending load, or timer (O(active) control ops). */
  const busyBindings = new Set();
  /** @type {Map<Element, MotionStoryRun>} */
  const activeRuns = new Map();
  /** @type {Map<string, { promise: Promise<any>, abortController: AbortController, waiters: Set<symbol>, aborted: boolean }>} */
  const pendingLoads = new Map();

  let rmQuery = null;
  let onRmChange = null;
  let rmUsesLegacy = false;
  let onVisibilityChange = null;
  let observer = null;
  /** @type {Set<string>} Warnings already printed. Bounded by `MAX_WARNINGS`. */
  const warned = new Set();

  function report(code, cause, story = null, slot = null) {
    if (typeof onError === "function") {
      try {
        onError({ code, story, slot, cause });
      } catch (error) {
        globalThis.reportError?.(error);
      }
      return;
    }
    const key = `${code}: ${story === null ? "an inline story" : `story "${story}"`}`;
    if (warned.has(key) || warned.size >= MAX_WARNINGS) return;
    warned.add(key);
    console.warn(`${key} ${ERROR_HELP[code]}`, cause);
  }

  /** Call a run method that runs story callbacks. Returns false when one of them threw. */
  function guard(run, action) {
    try {
      action();
      return true;
    } catch (error) {
      run.cancel();
      run._report("story-threw", error);
      return false;
    }
  }

  function isReducedMotion() {
    if (!respectReducedMotion) return false;
    if (rmQuery) return Boolean(rmQuery.matches);
    return prefersReducedMotion();
  }

  function getPauseMask(binding) {
    return globalPauseMask | binding.pauseMask;
  }

  function syncBusy(binding) {
    if (
      binding.run !== null ||
      binding.pendingLoad !== null ||
      binding.intentTimer !== null ||
      binding.clickHoldTimer !== null
    ) {
      busyBindings.add(binding);
    } else {
      busyBindings.delete(binding);
    }
  }

  function clearBindingTimers(binding) {
    if (binding.intentTimer !== null) {
      clearTimer(binding.intentTimer);
      binding.intentTimer = null;
    }
    if (binding.clickHoldTimer !== null) {
      clearTimer(binding.clickHoldTimer);
      binding.clickHoldTimer = null;
    }
    syncBusy(binding);
  }

  function releaseWaiter(name, token) {
    const entry = pendingLoads.get(name);
    if (!entry || !entry.waiters.delete(token)) return;
    if (entry.waiters.size === 0 && !entry.aborted) {
      entry.aborted = true;
      pendingLoads.delete(name);
      entry.abortController.abort();
    }
  }

  function releaseBindingLoad(binding) {
    if (!binding.pendingLoad) return;
    const { name, token } = binding.pendingLoad;
    binding.pendingLoad = null;
    syncBusy(binding);
    releaseWaiter(name, token);
  }

  function stopBinding(binding) {
    binding.epoch += 1;
    releaseBindingLoad(binding);
    clearBindingTimers(binding);
    binding.pausedByMask = false;
    binding.releaseAfterHold = false;
    const run = binding.run;
    if (run) {
      run.cancel();
      if (binding.run === run) {
        binding.run = null;
        if (activeRuns.get(binding.slot) === run) {
          activeRuns.delete(binding.slot);
        }
      }
    }
    syncBusy(binding);
  }

  function scheduleClickHold(binding, run) {
    if (binding.clickHoldTimer !== null) {
      clearTimer(binding.clickHoldTimer);
      binding.clickHoldTimer = null;
    }
    binding.clickHoldTimer = setTimer(() => {
      binding.clickHoldTimer = null;
      syncBusy(binding);
      if (
        !disposed &&
        !binding.hovered &&
        binding.run === run &&
        run.state === "held" &&
        getPauseMask(binding) === 0
      ) {
        run.release();
      }
    }, binding.clickHoldMs);
    busyBindings.add(binding);
  }

  function applyPauseState(binding, policy) {
    binding.epoch += 1;
    releaseBindingLoad(binding);
    clearBindingTimers(binding);
    const run = binding.run;
    if (!run) return;
    if (policy === "stop") {
      stopBinding(binding);
      return;
    }
    if (run.state === "running" || run.state === "reversing") {
      guard(run, () => run.pause());
      if (run.state === "paused") {
        binding.pausedByMask = true;
      }
    }
  }

  function applyResumeIfUnblocked(binding) {
    if (disposed || getPauseMask(binding) !== 0 || isReducedMotion()) return;
    const run = binding.run;
    if (!run) return;
    if (binding.pausedByMask && run.state === "paused") {
      binding.pausedByMask = false;
      run.resume();
    } else if (
      run.state === "held" &&
      binding.releaseAfterHold &&
      !binding.hovered &&
      binding.clickHoldTimer === null
    ) {
      scheduleClickHold(binding, run);
    }
  }

  function attachGlobalResources() {
    if (globalAttached) return;
    globalAttached = true;

    if (
      respectReducedMotion &&
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function"
    ) {
      rmQuery = window.matchMedia(REDUCED_MOTION_QUERY) || null;
      if (rmQuery) {
        onRmChange = (e) => {
          const matches = typeof e?.matches === "boolean" ? e.matches : Boolean(rmQuery?.matches);
          if (matches) {
            stopAll();
            for (const entry of pendingLoads.values()) {
              if (!entry.aborted) {
                entry.aborted = true;
                entry.abortController.abort();
              }
            }
            pendingLoads.clear();
          }
        };
        if (typeof rmQuery.addEventListener === "function") {
          rmQuery.addEventListener("change", onRmChange);
          rmUsesLegacy = false;
        } else if (typeof rmQuery.addListener === "function") {
          rmQuery.addListener(onRmChange);
          rmUsesLegacy = true;
        }
      }
    }

    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      if (document.hidden === true) {
        globalPauseMask |= PAUSE_HIDDEN;
      } else {
        globalPauseMask &= ~PAUSE_HIDDEN;
      }
      onVisibilityChange = () => {
        if (disposed) return;
        if (document.hidden === true) {
          if (!(globalPauseMask & PAUSE_HIDDEN)) {
            globalPauseMask |= PAUSE_HIDDEN;
            for (const binding of [...busyBindings]) {
              applyPauseState(binding, hiddenPolicy);
            }
          }
        } else if (globalPauseMask & PAUSE_HIDDEN) {
          globalPauseMask &= ~PAUSE_HIDDEN;
          for (const binding of [...busyBindings]) {
            applyResumeIfUnblocked(binding);
          }
        }
      };
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver((entries) => {
        if (disposed || !Array.isArray(entries)) return;
        for (const entry of entries) {
          const binding = bindings.get(entry.target);
          if (!binding) continue;
          if (entry.isIntersecting === false) {
            if (!(binding.pauseMask & PAUSE_OFFSCREEN)) {
              binding.pauseMask |= PAUSE_OFFSCREEN;
              applyPauseState(binding, offscreenPolicy);
            }
          } else if (entry.isIntersecting === true) {
            if (binding.pauseMask & PAUSE_OFFSCREEN) {
              binding.pauseMask &= ~PAUSE_OFFSCREEN;
              applyResumeIfUnblocked(binding);
            }
          }
        }
      }, observerOptions);
    }
  }

  function detachGlobalResources() {
    if (!globalAttached) return;
    globalAttached = false;

    if (rmQuery && onRmChange) {
      if (rmUsesLegacy) {
        rmQuery.removeListener?.(onRmChange);
      } else {
        rmQuery.removeEventListener?.("change", onRmChange);
      }
    }
    rmQuery = null;
    onRmChange = null;
    rmUsesLegacy = false;

    if (
      onVisibilityChange &&
      typeof document !== "undefined" &&
      typeof document.removeEventListener === "function"
    ) {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
    onVisibilityChange = null;
    globalPauseMask &= ~PAUSE_HIDDEN;

    if (observer) {
      for (const binding of bindings.values()) {
        if (binding.observed) {
          observer.unobserve(binding.slot);
          binding.observed = false;
        }
      }
      observer.disconnect();
    }
    observer = null;
  }

  function acquireStoryLoad(name, token) {
    const existing = pendingLoads.get(name);
    if (existing && !existing.aborted) {
      existing.waiters.add(token);
      return existing.promise;
    }

    const abortController = new AbortController();
    const entry = {
      promise: null,
      abortController,
      waiters: new Set([token]),
      aborted: false,
    };
    pendingLoads.set(name, entry);

    // Resolves to `{ story, code, cause }`, so that each caller reports a failure for its own slot.
    const settle = (story, code, cause) => {
      if (pendingLoads.get(name) === entry) {
        pendingLoads.delete(name);
      }
      if (disposed || entry.aborted) return { story: null };
      if (story) storyMap.set(name, story);
      return { story, code, cause };
    };
    // The entry is complete before `loadStory()` runs, because that function may ask for this story again.
    let answer;
    entry.promise = new Promise((resolve) => (answer = resolve)).then(
      (loaded) => {
        if (isValidStory(loaded)) return settle(loaded);
        // `null` and `undefined` mean "no story for this name". Anything else is a mistake.
        return loaded == null ? settle(null) : settle(null, "story-invalid", loaded);
      },
      (error) => settle(null, "story-load-failed", error)
    );
    try {
      answer(loadStory(name, abortController.signal));
    } catch (error) {
      answer(Promise.reject(error));
    }
    return entry.promise;
  }

  function startRunSync(binding, story, { name, restart, releaseAfterHold, seekMs, isOverride }) {
    const { slot } = binding;
    const isSeek = seekMs !== null;
    let existing = binding.run;

    // The host has just swapped its icon and the observer has not told the run yet.
    if (existing && !existing._stage.isPlaced()) {
      existing.cancel();
      existing = binding.run;
    }

    if (existing) {
      if (isSeek) {
        if (!guard(existing, () => existing.seek(seekMs))) return null;
        binding.pausedByMask = false;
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
      // An `onDone` callback may start the next story itself. That one stays, unless the caller
      // asked for a story by hand: then `play()` in a callback gives `null`.
      binding.replacing = Boolean(isOverride);
      existing.cancel();
      binding.replacing = false;
      if (binding.run) return binding.run;
    }

    // A callback may also have removed this binding.
    if (bindings.get(slot) !== binding) return null;
    if (!isSeek && !isSlotConnected(slot)) return null;
    let originalSvg = slot.querySelector?.("svg");
    // A copy comes first only when its original has just left, and the observer has not told its run.
    for (let run; (run = runsBySvg.get(originalSvg)) && run.stageSvg === originalSvg; ) {
      run.cancel();
      originalSvg = slot.querySelector("svg");
    }
    if (!originalSvg) return null;

    let run;
    try {
      run = new MotionStoryRun(slot, originalSvg, story, playbackRate, {
        respectReducedMotion,
        isReducedMotion,
        report: (code, cause) => report(code, cause, name, slot),
      });
    } catch (error) {
      report("stage-failed", error, name, slot);
      return null;
    }
    binding.run = run;
    binding.pausedByMask = false;
    binding.releaseAfterHold = Boolean(!isSeek && releaseAfterHold && run.holds);
    activeRuns.set(slot, run);
    busyBindings.add(binding);

    run.onDone(() => {
      if (binding.run === run) {
        if (binding.clickHoldTimer !== null) {
          clearTimer(binding.clickHoldTimer);
          binding.clickHoldTimer = null;
        }
        binding.run = null;
        binding.pausedByMask = false;
        binding.releaseAfterHold = false;
        if (activeRuns.get(slot) === run) {
          activeRuns.delete(slot);
        }
        syncBusy(binding);
      }
    });

    if (binding.releaseAfterHold) {
      run.onHeld(() => {
        if (disposed || binding.run !== run || getPauseMask(binding) !== 0) return;
        scheduleClickHold(binding, run);
      });
    }

    const started = guard(run, () => {
      story.animate(run.stageSvg, run);
      if (isSeek) {
        run.seek(seekMs);
      } else {
        run.start();
      }
    });
    return started ? run : null;
  }

  function bind(host, slot, storyOrName, bindOptions = {}) {
    if (disposed || !host || !slot) return () => {};
    let storyName = null;
    let inlineStory = null;
    if (typeof storyOrName === "string" && storyOrName) {
      storyName = storyOrName;
    } else if (isValidStory(storyOrName)) {
      inlineStory = storyOrName;
    } else {
      return () => {};
    }

    const previous = bindings.get(slot);
    if (previous) {
      previous.dispose();
    }

    const intentMs = Number.isFinite(bindOptions?.intentMs)
      ? Math.max(0, bindOptions.intentMs)
      : baseIntentMs;
    const clickHoldMs = Number.isFinite(bindOptions?.clickHoldMs)
      ? Math.max(0, bindOptions.clickHoldMs)
      : baseClickHoldMs;
    const enableHover = bindOptions?.hover !== false;

    let bindingDisposed = false;
    const binding = {
      host,
      slot,
      storyName,
      story: inlineStory,
      intentMs,
      clickHoldMs,
      epoch: 0,
      hovered: false,
      pauseMask: 0,
      pausedByMask: false,
      releaseAfterHold: false,
      replacing: false,
      intentTimer: null,
      clickHoldTimer: null,
      pendingLoad: null,
      run: null,
      observed: false,
      dispose: null,
    };

    const handleLeave = () => {
      binding.hovered = false;
      binding.epoch += 1;
      releaseBindingLoad(binding);
      clearBindingTimers(binding);
      const run = binding.run;
      if (run && run.holds) {
        if (getPauseMask(binding) !== 0) {
          stopBinding(binding);
        } else {
          run.release();
        }
      }
    };

    let handleEnter = null;
    if (enableHover && typeof host.addEventListener === "function") {
      handleEnter = (e) => {
        if (disposed || e?.pointerType === "touch") return;
        binding.hovered = true;
        clearBindingTimers(binding);
        if (isReducedMotion() || getPauseMask(binding) !== 0) return;

        const existing = binding.run;
        if (existing && existing.holds && existing.state === "reversing") {
          existing.resumeForward();
          return;
        }

        const epoch = binding.epoch;
        if (binding.intentMs <= 0) {
          play(slot, { restart: false });
          return;
        }
        binding.intentTimer = setTimer(() => {
          binding.intentTimer = null;
          syncBusy(binding);
          if (
            disposed ||
            bindings.get(slot) !== binding ||
            binding.epoch !== epoch ||
            !binding.hovered ||
            isReducedMotion() ||
            getPauseMask(binding) !== 0
          ) {
            return;
          }
          play(slot, { restart: false });
        }, binding.intentMs);
        busyBindings.add(binding);
      };
      host.addEventListener("pointerenter", handleEnter);
      host.addEventListener("pointerleave", handleLeave);
      host.addEventListener("pointercancel", handleLeave);
      host.addEventListener("blur", handleLeave);
    }

    const disposeBinding = () => {
      if (bindingDisposed) return;
      bindingDisposed = true;
      if (handleEnter && typeof host.removeEventListener === "function") {
        host.removeEventListener("pointerenter", handleEnter);
        host.removeEventListener("pointerleave", handleLeave);
        host.removeEventListener("pointercancel", handleLeave);
        host.removeEventListener("blur", handleLeave);
      }
      binding.hovered = false;
      // First, so that an `onDone` callback cannot start another story here.
      if (bindings.get(slot) === binding) {
        bindings.delete(slot);
      }
      stopBinding(binding);
      if (observer && binding.observed) {
        observer.unobserve(slot);
        binding.observed = false;
      }
      if (bindings.size === 0) {
        detachGlobalResources();
      }
    };
    binding.dispose = disposeBinding;

    bindings.set(slot, binding);
    if (!globalAttached) {
      attachGlobalResources();
    }
    if (observer) {
      observer.observe(slot);
      binding.observed = true;
    }

    return disposeBinding;
  }

  function play(slot, playOptions = {}) {
    if (disposed) return null;
    const binding = bindings.get(slot);
    if (!binding || binding.replacing) return null;

    const { restart = true, releaseAfterHold = false, seekMs = null, story: overrideStory } =
      playOptions ?? {};
    const isSeek = seekMs !== null && seekMs !== undefined;
    const normalizedSeek = isSeek ? seekMs : null;

    if (!isSeek && isReducedMotion()) return null;
    clearBindingTimers(binding);
    if (!isSeek && getPauseMask(binding) !== 0) return null;
    if (!isSeek && !isSlotConnected(slot)) return null;

    const override = isValidStory(overrideStory) ? overrideStory : null;
    const resolved =
      override ??
      binding.story ??
      (binding.storyName ? storyMap.get(binding.storyName) : null);

    if (resolved) {
      binding.epoch += 1;
      releaseBindingLoad(binding);
      return startRunSync(binding, resolved, {
        name: override ? null : binding.storyName,
        restart,
        releaseAfterHold,
        seekMs: normalizedSeek,
        isOverride: override !== null,
      });
    }

    if (!binding.storyName || typeof loadStory !== "function") {
      return null;
    }

    const name = binding.storyName;
    const prevLoad = binding.pendingLoad;
    const epoch = ++binding.epoch;
    const token = Symbol();
    // Before `loadStory()` runs: a `stop()` or `dispose()` inside it must find this load and abort it.
    binding.pendingLoad = { name, token };
    busyBindings.add(binding);
    const promise = acquireStoryLoad(name, token);
    if (prevLoad) {
      releaseWaiter(prevLoad.name, prevLoad.token);
    }

    return promise.then(({ story: loaded, code, cause }) => {
      if (binding.pendingLoad?.token === token) {
        binding.pendingLoad = null;
        syncBusy(binding);
      }
      releaseWaiter(name, token);

      if (disposed || bindings.get(slot) !== binding || binding.epoch !== epoch) return null;
      if (code) report(code, cause, name, slot);
      if (!loaded) return null;
      if (!isSeek && (isReducedMotion() || getPauseMask(binding) !== 0 || !isSlotConnected(slot))) {
        return null;
      }
      return startRunSync(binding, loaded, {
        name,
        restart,
        releaseAfterHold,
        seekMs: normalizedSeek,
      });
    });
  }

  function seek(slot, ms) {
    if (disposed) return null;
    const binding = bindings.get(slot);
    if (!binding) return null;
    clearBindingTimers(binding);
    if (ms === null || ms === "rest") {
      stopBinding(binding);
      return null;
    }
    return play(slot, { restart: false, seekMs: ms });
  }

  function stop(slot) {
    const binding = bindings.get(slot);
    if (binding) stopBinding(binding);
  }

  function stopAll() {
    for (const binding of [...busyBindings]) {
      stopBinding(binding);
    }
  }

  function pauseAll() {
    if (disposed || globalPauseMask & PAUSE_MANUAL) return;
    globalPauseMask |= PAUSE_MANUAL;
    for (const binding of [...busyBindings]) {
      applyPauseState(binding, "pause");
    }
  }

  function resumeAll() {
    if (disposed || !(globalPauseMask & PAUSE_MANUAL)) return;
    globalPauseMask &= ~PAUSE_MANUAL;
    for (const binding of [...busyBindings]) {
      applyResumeIfUnblocked(binding);
    }
  }

  function setPlaybackRate(rate) {
    if (!Number.isFinite(rate)) return;
    playbackRate = Math.max(MIN_RATE, rate);
    for (const run of activeRuns.values()) {
      run.setRate(playbackRate);
    }
  }

  function registerStory(name, story) {
    if (typeof name !== "string" || !name || !isValidStory(story)) return;
    storyMap.set(name, story);
  }

  function preload(name) {
    if (disposed || typeof name !== "string" || !name) return Promise.resolve(null);
    const cached = storyMap.get(name);
    if (cached) return Promise.resolve(cached);
    if (typeof loadStory !== "function" || isReducedMotion()) return Promise.resolve(null);

    const token = Symbol();
    return acquireStoryLoad(name, token).then(({ story, code, cause }) => {
      releaseWaiter(name, token);
      if (code && !disposed) report(code, cause, name);
      return story;
    });
  }

  function getStats() {
    return {
      bindings: bindings.size,
      activeRuns: activeRuns.size,
      pendingLoads: pendingLoads.size,
      observing: Boolean(observer),
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const binding of [...bindings.values()]) {
      binding.dispose();
    }
    bindings.clear();
    busyBindings.clear();
    activeRuns.clear();
    for (const entry of pendingLoads.values()) {
      if (!entry.aborted) {
        entry.aborted = true;
        entry.abortController.abort();
      }
    }
    pendingLoads.clear();
    detachGlobalResources();
    globalPauseMask = 0;
  }

  return {
    bind,
    play,
    seek,
    stop,
    stopAll,
    pauseAll,
    resumeAll,
    setPlaybackRate,
    registerStory,
    preload,
    getStats,
    dispose,
    destroy: dispose,
  };
}
