export type MotionEasingName = "linear" | "out" | "inOut" | "soft" | "spring" | "draw";
export type MotionEasing = MotionEasingName | ((u: number) => number);
export type MotionRunState =
  | "idle"
  | "running"
  | "paused"
  | "held"
  | "reversing"
  | "seeking"
  | "finished"
  | "cancelled";
export type MotionTerminalState = "finished" | "cancelled";
export type MotionPolicy = "pause" | "stop";

export type MotionTrackFn = (ms: number) => number;

export interface MotionTracks {
  x?: MotionTrackFn;
  y?: MotionTrackFn;
  rotate?: MotionTrackFn;
  opacity?: MotionTrackFn;
}

export interface MotionTrackEnd {
  x?: number;
  y?: number;
  rotate?: number;
  opacity?: number;
}

export interface MotionTrackOptions {
  delay?: number;
  end?: MotionTrackEnd | null;
}

export interface MotionWaapiOptions {
  duration?: number;
  delay?: number;
  easing?: string;
  fill?: FillMode;
}

export interface MotionDrawOptions {
  duration?: number;
  delay?: number;
  mode?: "retract-draw" | "loop" | "appear";
  ease?: MotionEasing;
}

export interface MotionMorphOptions {
  duration?: number;
  delay?: number;
  onUpdate: (progress: number, localMs: number) => void;
}

export interface MotionMorphEntry {
  duration: number;
  delay: number;
  onUpdate: (progress: number, localMs: number) => void;
}

export interface MotionReleaseOptions {
  force?: boolean;
}

export interface MotionStoryRunOptions {
  respectReducedMotion?: boolean;
  leaveRate?: number;
}

export interface MotionStory {
  duration?: number;
  holds?: boolean;
  animate: (svg: SVGSVGElement, ctx: MotionStoryRun) => void;
}

export type MotionStoryLoader = (
  name: string,
  signal: AbortSignal
) => MotionStory | null | undefined | Promise<MotionStory | null | undefined>;

/**
 * - `story-load-failed`: `loadStory()` threw or rejected.
 * - `story-invalid`: `loadStory()` gave a value that is not a story. `null` and `undefined` are legal: no story.
 * - `story-threw`: `animate()`, a morph, an `onTime`, `onHeld` or `onDone` callback, or a clean-up threw.
 * - `stage-failed`: the moving copy cannot be placed beside the `<svg>`.
 */
export type MotionErrorCode = "story-load-failed" | "story-invalid" | "story-threw" | "stage-failed";

export interface MotionError {
  code: MotionErrorCode;
  /** The name given to `bind()` or `preload()`, or `null` for an inline story. */
  story: string | null;
  /** The slot that stays at rest, or `null` when `preload()` failed. */
  slot: Element | null;
  /** The value that was thrown, or for `story-invalid` the value that `loadStory()` gave. */
  cause: unknown;
}

export interface MotionControllerOptions {
  stories?: Record<string, MotionStory> | Map<string, MotionStory>;
  loadStory?: MotionStoryLoader;
  playbackRate?: number;
  intentMs?: number;
  clickHoldMs?: number;
  offscreenPolicy?: MotionPolicy;
  hiddenPolicy?: MotionPolicy;
  respectReducedMotion?: boolean;
  observerOptions?: IntersectionObserverInit;
  /**
   * Called for every story failure. The icon is already back at rest. Without it, the controller prints
   * one `console.warn` for each code and story name, and at most 50 in total.
   */
  onError?: (error: MotionError) => void;
}

export interface MotionBindOptions {
  intentMs?: number;
  clickHoldMs?: number;
  hover?: boolean;
}

export interface MotionPlayOptions {
  restart?: boolean;
  releaseAfterHold?: boolean;
  seekMs?: number | null;
  /** Plays instead of the bound story. It also wins over a story that an `onDone` callback starts while `play()` ends the last one. */
  story?: MotionStory;
}

export interface MotionControllerStats {
  bindings: number;
  activeRuns: number;
  pendingLoads: number;
  observing: boolean;
}

export declare function prefersReducedMotion(): boolean;

export declare class MotionStoryRun {
  slot: Element | null;
  /** The host's own node. A run hides it, and never removes, moves or re-inserts it. */
  originalSvg: SVGSVGElement | null;
  /** The moving copy: the next sibling of `originalSvg` while the run lives. */
  stageSvg: SVGSVGElement | null;
  story: MotionStory;
  duration: number;
  baseRate: number;
  leaveRate: number;
  holds: boolean;
  waapis: Animation[];
  morphs: MotionMorphEntry[];
  cleanups: Array<() => void>;
  doneCallbacks: Array<(state: MotionTerminalState) => void>;
  heldCallbacks: Array<() => void>;
  timeListeners: Array<(currentTime: number, duration: number, state: MotionRunState) => void>;
  state: MotionRunState;
  direction: 1 | -1;
  currentTime: number;

  constructor(
    slot: Element,
    originalSvg: SVGSVGElement,
    story: MotionStory,
    playbackRate?: number,
    options?: MotionStoryRunOptions
  );

  track(
    el: Element | null | undefined,
    tracks: MotionTracks,
    duration?: number,
    opts?: MotionTrackOptions
  ): Animation | null;

  waapi(
    el: Element | null | undefined,
    keyframes: Keyframe[] | PropertyIndexedKeyframes,
    opts?: MotionWaapiOptions
  ): Animation | null;

  draw(
    el: SVGGeometryElement | null | undefined,
    opts?: MotionDrawOptions
  ): Animation | null;

  morph(opts: MotionMorphOptions): MotionMorphEntry | null;
  renderAt(ms: number): void;
  start(): void;
  pause(): void;
  resume(): void;
  seek(ms: number): void;
  resumeForward(): void;
  release(opts?: MotionReleaseOptions): void;
  setRate(rate: number): void;
  cancel(): void;
  onTime(cb: (currentTime: number, duration: number, state: MotionRunState) => void): () => void;
  onHeld(cb: () => void): () => void;
  onDone(cb: (state: MotionTerminalState) => void): () => void;
}

export interface MotionController {
  bind(
    host: EventTarget | Element | null | undefined,
    slot: Element | null | undefined,
    storyOrName: string | MotionStory,
    bindOptions?: MotionBindOptions
  ): () => void;
  play(
    slot: Element,
    options?: MotionPlayOptions
  ): MotionStoryRun | Promise<MotionStoryRun | null> | null;
  seek(
    slot: Element,
    ms: number | "rest" | null
  ): MotionStoryRun | Promise<MotionStoryRun | null> | null;
  stop(slot: Element): void;
  stopAll(): void;
  pauseAll(): void;
  resumeAll(): void;
  setPlaybackRate(rate: number): void;
  registerStory(name: string, story: MotionStory): void;
  preload(name: string): Promise<MotionStory | null>;
  getStats(): MotionControllerStats;
  dispose(): void;
  destroy(): void;
}

export declare function createMotionController(
  options?: MotionControllerOptions
): MotionController;
