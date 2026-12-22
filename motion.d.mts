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
  originalSvg: SVGSVGElement | null;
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
