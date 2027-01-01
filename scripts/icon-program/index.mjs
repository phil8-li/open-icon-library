// Public barrel for the repository-only Icon Program toolchain (`scripts/icon-program/`).

export { createBrief } from "./brief.mjs"
export { FALLBACK_CLASS_LIMITS, OPTICAL_CLASSES, getClassLimitsSync, inferClass, loadOpticalClasses, measureInkExtent } from "./classes.mjs"
export { ROOT_16, ROOT_24, buildCompactProgram, compileProgram, resolveProgramInput } from "./compiler.mjs"
export { ERROR_CODES, IconProgramError, formatIssues, issue } from "./errors.mjs"
export { fitProgram, formatFitReport } from "./fit.mjs"
export {
  CANVAS,
  LIVE_MAX,
  LIVE_MIN,
  NORMATIVE_RADII,
  SIGNATURE_HANDLE,
  STROKE,
  buildArcPath,
  buildBarrelPath,
  buildPolylinePath,
  computeElementBounds,
  cutElementWithGap,
  fmt,
  isNormativeRadius,
  isOnHalfGrid,
  measurePairGap,
  nearestNormativeRadius,
  snapHalf,
  softCornerCubic,
  softRectPath,
} from "./geometry.mjs"
export { DEFAULT_MIN_GAP, HARD_MIN_GAP, checkCompiledProgram } from "./rules.mjs"
export { scaffoldStory } from "./story-scaffold.mjs"
