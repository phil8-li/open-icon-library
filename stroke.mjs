// Numeric strings are valid SVG lengths. Never coerce booleans, hex/bin/oct literals, or CSS units.
export function isPositive(value) {
  return (typeof value === "number" || (typeof value === "string" && parseFloat(value) == value)) && value > 0 && value < Infinity
}

/** Preserve the caller's stroke whenever absolute scaling isn't meaningful. */
export function resolveIconStroke(size, strokeWidth = 2, absolute, viewBoxWidth = 24) {
  return absolute && isPositive(size) && isPositive(strokeWidth) && isPositive(viewBoxWidth) && isPositive(size = strokeWidth * viewBoxWidth / size) ? size : strokeWidth
}
