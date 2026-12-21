/** Preserve CSS stroke values for relative sizes and avoid non-finite attributes. */
export function resolveIconStroke(size, strokeWidth = 2, absolute = false, viewBoxWidth = 24) {
  const px = Number(size)
  const stroke = Number(strokeWidth)
  if (!absolute || !Number.isFinite(px) || px <= 0 || !Number.isFinite(stroke)) return strokeWidth
  const scaled = stroke * viewBoxWidth / px
  return Number.isFinite(scaled) ? scaled : strokeWidth
}
