// Coded errors and structured diagnostics for the icon program toolchain.
// Every error carries a stable `code`, starts its message with `${code}: `,
// and tells the author which named part to change and by how much.

export const ERROR_CODES = Object.freeze({
  INVALID_PROGRAM: "ICON_INVALID_PROGRAM",
  UNKNOWN_PART: "ICON_UNKNOWN_PART",
  UNKNOWN_ANCHOR: "ICON_UNKNOWN_ANCHOR",
  CYCLIC_RELATION: "ICON_CYCLIC_RELATION",
  NON_CANONICAL_STYLE: "ICON_NON_CANONICAL_STYLE",
  OFF_GRID: "ICON_OFF_GRID",
  NON_NORMATIVE_RADIUS: "ICON_NON_NORMATIVE_RADIUS",
  OUT_OF_LIVE_AREA: "ICON_OUT_OF_LIVE_AREA",
  TIGHT_GAP: "ICON_TIGHT_GAP",
  CLOSED_COUNTER: "ICON_CLOSED_COUNTER",
  PINHOLE: "ICON_PINHOLE",
  OFF_CENTER: "ICON_OFF_CENTER",
  TOO_BIG: "ICON_TOO_BIG",
  TOO_SMALL: "ICON_TOO_SMALL",
  TOO_HEAVY: "ICON_TOO_HEAVY",
  TOO_LIGHT: "ICON_TOO_LIGHT",
  OPTICS_VIOLATION: "ICON_OPTICS_VIOLATION",
  STORY_INCOMPLETE: "ICON_STORY_INCOMPLETE",
})

export class IconProgramError extends Error {
  constructor(code, message, details = {}) {
    const prefixed = message.startsWith(`${code}:`) ? message : `${code}: ${message}`
    super(prefixed)
    this.name = "IconProgramError"
    this.code = code
    this.parts = details.parts ?? (details.part ? [details.part] : [])
    this.suggestion = details.suggestion ?? null
    this.measured = details.measured ?? null
    this.limit = details.limit ?? null
    this.issues = details.issues ?? null
  }
}

export function issue(code, message, details = {}) {
  const text = message.startsWith(`${code}:`) ? message : `${code}: ${message}`
  return {
    code,
    message: text,
    parts: details.parts ?? (details.part ? [details.part] : []),
    suggestion: details.suggestion ?? null,
    measured: details.measured ?? null,
    limit: details.limit ?? null,
  }
}

export function formatIssues(issues) {
  return issues
    .map((entry) => (entry.suggestion && !entry.message.includes(entry.suggestion)
      ? `${entry.message} ${entry.suggestion}`
      : entry.message))
    .join("\n")
}
