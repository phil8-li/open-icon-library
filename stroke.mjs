// Numeric strings are valid SVG lengths. Never coerce booleans or CSS units.
export function isPositive(value) {
  return (typeof value === "number" || typeof value === "string") && value > 0 && value < Infinity
}

/** Preserve the caller's stroke whenever absolute scaling isn't meaningful. */
export function resolveIconStroke(size, strokeWidth = 2, absolute = false, viewBoxWidth = 24) {
  if (absolute && isPositive(size) && isPositive(strokeWidth) && isPositive(viewBoxWidth)) {
    const scaled = strokeWidth * viewBoxWidth / size
    if (isPositive(scaled)) return scaled
  }
  return strokeWidth
}
