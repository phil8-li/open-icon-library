/** @internal */
export const SPRITE_ROOT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" display="none" style="display:none" aria-hidden="true">'

const DECIMAL = /^(?:\d+\.?\d*|\.\d+)$/
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

function formatNum(n) {
  return String(Number(n.toFixed(6)))
}

function viewBoxWidth(attrs) {
  const m = attrs.match(/\sviewBox="([^"]*)"/)
  if (!m) return 24
  const parts = m[1].trim().split(/[\s,]+/)
  const w = parts.length === 4 ? Number(parts[2]) : NaN
  return Number.isFinite(w) && w > 0 ? w : 24
}

function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 0; i < a.length; i++) {
    let diagonal = i
    row[0] = i + 1
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]
      row[j] = Math.min(above + 1, row[j - 1] + 1, diagonal + (a[i] !== b[j - 1]))
      diagonal = above
    }
  }
  return row[b.length]
}

const MAX_HINT_NAMES = 5
const MAX_DISPLAY_NAMES = 10
const MAX_DISPLAY_LEN = 64

function nearNames(query, candidates, maxCatalogLen) {
  const q = query.toLowerCase()
  if (!q || q.length > maxCatalogLen + 16 || q.length > 128) return []
  const limit = Math.max(2, Math.floor(q.length / 2) + 1)
  const scored = []
  for (const name of candidates) {
    const contains = q.length >= 2 && (name.includes(q) || q.includes(name))
    if (!contains && Math.abs(q.length - name.length) > limit) continue
    const d = editDistance(q, name)
    if (d <= limit || contains) {
      scored.push([contains ? Math.min(d, 1.5) : d, name])
    }
  }
  scored.sort((x, y) => (x[0] - y[0]) || cmp(x[1], y[1]))
  return scored.slice(0, 3).map(([, name]) => name)
}

function formatDisplayName(s) {
  return s.length > MAX_DISPLAY_LEN ? `${s.slice(0, MAX_DISPLAY_LEN - 3)}...` : s
}

function makeError(code, message, names) {
  const err = new Error(`${code}: ${message}`)
  err.code = code
  err.names = names
  return err
}

/** @internal */
export function spriteSymbol(id, svg, options = {}) {
  const markup = String(svg ?? "").trim()
  const match = markup.match(/^<svg((?:\s+[\w:-]+="[^"]*")*)\s*>([\s\S]*)<\/svg>$/)
  if (!match) {
    throw new Error(`${id}: root <svg> must use double-quoted attributes`)
  }
  let attrs = match[1].replace(/\s+(xmlns|width|height)="[^"]*"/g, "")
  if (options.cssStroke) {
    const w = viewBoxWidth(attrs)
    attrs = attrs.replace(/\sstroke-width="([^"]*)"/, (whole, raw) => {
      const trimmed = raw.trim()
      if (!DECIMAL.test(trimmed)) return whole
      const n = Number(trimmed)
      if (!Number.isFinite(n) || n <= 0) return whole
      if (w === 24) return ` stroke-width="var(--icon-stroke, ${trimmed})"`
      const f = w / 24
      const m = n / f
      return ` stroke-width="calc(var(--icon-stroke, ${formatNum(m)}) * ${formatNum(f)})"`
    })
  }
  return `<symbol id="${id}"${attrs}>${match[2]}</symbol>`
}

function small(size) {
  return (typeof size === "number" || typeof size === "string") && parseFloat(size) == size && size > 0 && size <= 16
}

export function spriteHref(name, size, lookup, compact) {
  const has = id => {
    const node = lookup(id)
    return node === true || node?.localName === "symbol"
  }
  const id = "icon-" + name
  if (compact && small(size) && has(id + "-16")) return "#" + id + "-16"
  if (has(id)) return "#" + id
  throw makeError("SPRITE_UNKNOWN_ICON", "Include " + name + " in the sprite.", [name])
}

export function createSprite(icons, names, options = {}) {
  options ??= {}
  const { compact, size } = options
  const requested = new Set()
  const invalid = new Set()
  let hasEmpty = false
  for (const raw of names ?? []) {
    if (typeof raw !== "string") {
      invalid.add(String(raw))
      continue
    }
    const name = raw.trim()
    if (name) requested.add(name)
    else hasEmpty = true
  }
  if (!requested.size && !invalid.size) {
    throw makeError(
      "SPRITE_EMPTY",
      "no icon names provided. Pass at least one icon name from icons.json.",
      [],
    )
  }

  const list = [...icons]
  const byName = new Set()
  for (const icon of list) if (typeof icon?.name === "string") byName.add(icon.name)

  const unknown = [...invalid]
  if (hasEmpty) unknown.push("")
  for (const name of requested) {
    if (!byName.has(name)) unknown.push(name)
  }
  if (unknown.length > 0) {
    let maxCatalogLen = 0
    for (const name of byName) maxCatalogLen = Math.max(maxCatalogLen, name.length)
    const shown = unknown.slice(0, MAX_DISPLAY_NAMES)
    const details = shown.map((name, idx) => {
      const label = `"${formatDisplayName(name)}"`
      if (idx >= MAX_HINT_NAMES) return label
      const hints = nearNames(name, byName, maxCatalogLen)
      return hints.length ? `${label} (did you mean ${hints.join(", ")}?)` : label
    })
    const more = unknown.length > MAX_DISPLAY_NAMES ? `; and ${unknown.length - MAX_DISPLAY_NAMES} more` : ""
    throw makeError(
      "SPRITE_UNKNOWN_ICON",
      `unknown icon${unknown.length === 1 ? "" : "s"}: ${details.join("; ")}${more}. Check icon names against icons.json.`,
      unknown,
    )
  }

  const lines = []
  const useSmall = small(size)
  for (const icon of list) {
    if (!icon || !requested.delete(icon.name)) continue
    const id = "icon-" + icon.name
    if (compact || !useSmall || !icon.compactSvg) lines.push("  " + spriteSymbol(id, icon.svg, options))
    if ((compact || useSmall) && icon.compactSvg) lines.push("  " + spriteSymbol(id + "-16", icon.compactSvg, options))
  }

  return [SPRITE_ROOT, ...lines, "</svg>", ""].join("\n")
}
