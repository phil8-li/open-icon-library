/**
 * Isolated 380 ms navigation-selection motion stories for Open Icon Library.
 *
 * Zero dependencies, zero imports from `site/engine/`, zero runtime changes.
 * Coordinate space: 24 x 24 viewBox, +y downward, clockwise angles positive.
 * Every segment between adjacent keyframes uses smoothstep `3u^2 - 2u^3` on
 * elapsed time, returning byte-identically to the static selected glyph at
 * t = 0 ms and t = 380 ms.
 */

export const NAV_DURATION = 380

export const NAV_KEYS = Object.freeze({
  door: Object.freeze([[0, 0], [136, 1], [174, 1], [307, -0.075], [365, 0]]),
  upperWing: Object.freeze([[0, 0], [115, 1], [153, 1], [290, -0.09], [362, 0]]),
  lowerWing: Object.freeze([[0, 0], [28, 0], [150, 1], [173, 1], [322, -0.06], [380, 0]]),
  clapper: Object.freeze([[0, 0], [78, -15], [180, 10], [268, -4], [352, 0]]),
  body: Object.freeze([[0, 0], [45, 0], [132, -9], [238, 5], [320, -1.4], [380, 0]]),
  search: Object.freeze([[0, 0], [110, -5], [130, -5], [260, 3.5], [270, 3.5], [370, 0], [380, 0]]),
})

/** Smoothstep `3u^2 - 2u^3` between neighbouring keys, by elapsed time. Exact on every key. */
export function valueAt(keys, ms) {
  if (ms <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i += 1) {
    const [t0, v0] = keys[i - 1]
    const [t1, v1] = keys[i]
    if (ms === t1) return v1
    if (ms < t1) {
      const u = (ms - t0) / (t1 - t0)
      return v0 + (v1 - v0) * u * u * (3 - 2 * u)
    }
  }
  return keys.at(-1)[1]
}

/** Scale a keyframe table proportionally to a target duration for equal-time comparison harnesses. */
export function squeezeKeys(keys, targetDuration = NAV_DURATION) {
  const span = keys.at(-1)?.[0] ?? 0
  if (span <= 0) return keys.map(([t, v]) => [t, v])
  const scale = targetDuration / span
  return keys.map(([t, v], idx) => [idx === keys.length - 1 ? targetDuration : t * scale, v])
}

const num = (v) => String(Number(v.toFixed(3)))
const at = ([x, y]) => `${num(x)} ${num(y)}`
const move = ([x, y], [dx, dy], k) => [x + dx * k, y + dy * k]
const changed = (name) => new Error(`nav ${name}: the drawing changed. Measure the anchors again.`)

/** Home: widen and raise the doorway negative space while keeping roof, walls and base fixed. */
export function homeDoor(restD, k) {
  const shell = restD?.match(/^M9\.5 21(H6.+)h-3\.5v-4\.5a2\.5 2\.5 0 0 0-5 0Z$/)?.[1]
  if (!shell) throw changed("home")
  if (k === 0) return restD
  const w = 2.5 + 1.35 * k
  const y = 16.5 - 1.95 * k
  return `M${num(12 - w)} 21${shell}H${num(12 + w)}V${num(y)}A${num(w)} ${num(w)} 0 0 0 ${num(12 - w)} ${num(y)}Z`
}

export const PLANE_REST =
  "M6.355 12.444L2.422 8.677A3.608 3.608 0 0 1 4.923 2.463L20.003 2.488A3.608 3.608 0 0 1 23.098 7.939L15.334 20.997A3.608 3.608 0 0 1 8.734 20.035L7.27 14.224L16.473 9.004A1 1 0 0 0 15.486 7.265L6.355 12.444Z"

const R = 3.608
const NOSE = [19.99623, 6.09599]

const normal = (a, b) => {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const length = Math.hypot(dx, dy)
  return [(dy / length) * R, (-dx / length) * R]
}

const tangent = (p, c, side) => {
  const dx = p[0] - c[0]
  const dy = p[1] - c[1]
  const angle = Math.atan2(dy, dx) + side * Math.acos(R / Math.hypot(dx, dy))
  return [c[0] + R * Math.cos(angle), c[1] + R * Math.sin(angle)]
}

/** Chats: unfold upper and lower paper wings around the fixed nose and inner crease tip. */
export function planeWings(restD, upper, lower) {
  if (restD !== PLANE_REST) throw changed("paper-plane-filled")
  if (upper === 0 && lower === 0) return restD
  const p = move([6.355, 12.444], [-0.95, -1.52], upper)
  const cu = move([4.91728, 6.071], [0.12674, -1.81167], upper)
  const q = move([7.27, 14.224], [1.18, 1.24], lower)
  const cl = move([12.23262, 19.15334], [1.75927, 0.26787], lower)
  const top = normal(cu, NOSE)
  const side = normal(NOSE, cl)
  const arc = `A${R} ${R} 0 0 1 `
  return (
    `M${at(p)}L${at(tangent(p, cu, 1))}${arc}${at(move(cu, top, 1))}L${at(move(NOSE, top, 1))}${arc}${at(move(NOSE, side, 1))}` +
    `L${at(move(cl, side, 1))}${arc}${at(tangent(q, cl, -1))}L${at(q)}L16.473 9.004A1 1 0 0 0 15.486 7.265L${at(p)}Z`
  )
}

/** Search: compute the handle endpoint farthest from the lens centre (specimen: (21, 21)). */
export function handleTip(d, cx, cy) {
  const m = d
    ?.trim()
    .match(/^M\s*([+-]?[\d.]+)[,\s]+([+-]?[\d.]+)(?:\s*L\s*|[,\s]+)([+-]?[\d.]+)[,\s]+([+-]?[\d.]+)$/)
    ?.slice(1)
    .map(Number)
  if (!m || !m.every(Number.isFinite)) throw changed("search")
  const [a, b] = [
    [m[0], m[1]],
    [m[2], m[3]],
  ]
  return Math.hypot(a[0] - cx, a[1] - cy) > Math.hypot(b[0] - cx, b[1] - cy) ? a : b
}

const turn = (el, deg, [x, y]) => {
  if (deg === 0) el.removeAttribute("transform")
  else el.setAttribute("transform", `rotate(${num(deg)} ${num(x)} ${num(y)})`)
}

function makeStory(rig, duration = NAV_DURATION) {
  return {
    duration,
    holds: false,
    animate(svg, run) {
      const draw = rig(svg)
      run.morph({ duration, onUpdate: (_progress, ms) => draw(ms) })
    },
  }
}

/** Build a navigation story with optional custom keyframes (e.g. equal-duration comparison baselines). */
export function createNavStory(name, keysOverride = {}, duration = NAV_DURATION) {
  if (name === "home") {
    const doorKeys = keysOverride.door ?? NAV_KEYS.door
    return makeStory((svg) => {
      const path = svg.querySelector("path")
      if (!path) throw changed("home")
      const rest = path.getAttribute("d")
      homeDoor(rest, 0)
      return (ms) => path.setAttribute("d", homeDoor(rest, valueAt(doorKeys, ms)))
    }, duration)
  }

  if (name === "paper-plane-filled") {
    const upperKeys = keysOverride.upperWing ?? NAV_KEYS.upperWing
    const lowerKeys = keysOverride.lowerWing ?? NAV_KEYS.lowerWing
    return makeStory((svg) => {
      const path = svg.querySelector("path")
      if (!path) throw changed("paper-plane-filled")
      const rest = path.getAttribute("d")
      planeWings(rest, 0, 0)
      return (ms) =>
        path.setAttribute("d", planeWings(rest, valueAt(upperKeys, ms), valueAt(lowerKeys, ms)))
    }, duration)
  }

  if (name === "bell") {
    const clapperKeys = keysOverride.clapper ?? NAV_KEYS.clapper
    const bodyKeys = keysOverride.body ?? NAV_KEYS.body
    return makeStory((svg) => {
      const paths = [...svg.querySelectorAll("path")]
      const body = paths.find((el) => /z\s*$/i.test(el.getAttribute("d") ?? ""))
      const clapper = paths.find((el) => el !== body)
      if (!body || !clapper) throw changed("bell")
      return (ms) => {
        turn(clapper, valueAt(clapperKeys, ms), [12, 12])
        turn(body, valueAt(bodyKeys, ms), [12, 3])
      }
    }, duration)
  }

  if (name === "search") {
    const searchKeys = keysOverride.search ?? NAV_KEYS.search
    return makeStory((svg) => {
      const lens = svg.querySelector("circle")
      const handle = svg.querySelector("path")
      if (!lens || !handle) throw changed("search")
      const cx = Number(lens.getAttribute("cx"))
      const cy = Number(lens.getAttribute("cy"))
      if (!Number.isFinite(cx) || !Number.isFinite(cy)) throw changed("search")
      const pivot = handleTip(handle.getAttribute("d"), cx, cy)
      return (ms) => {
        const deg = valueAt(searchKeys, ms)
        turn(lens, deg, pivot)
        turn(handle, deg, pivot)
      }
    }, duration)
  }

  throw new Error(`nav ${name}: unknown navigation story.`)
}

export const NAV_STORIES = Object.freeze({
  home: createNavStory("home"),
  "paper-plane-filled": createNavStory("paper-plane-filled"),
  bell: createNavStory("bell"),
  search: createNavStory("search"),
})

/**
 * Wrap any morph/WAAPI story into an equal-duration proportionally time-squeezed
 * story (default 380 ms) for apples-to-apples 10 ms measurement comparisons.
 */
export function createProportionalStory(sourceStory, targetDuration = NAV_DURATION) {
  const sourceDuration = Math.max(1, Number(sourceStory?.duration) || targetDuration)
  return {
    duration: targetDuration,
    holds: false,
    animate(svg, run) {
      const innerMorphs = []
      const innerWaapis = []
      const proxy = {
        duration: sourceDuration,
        holds: false,
        stageSvg: svg,
        morph(opts) {
          if (opts && typeof opts.onUpdate === "function") {
            const dur = Math.max(1, Number(opts.duration) || sourceDuration)
            const delay = Number(opts.delay) || 0
            innerMorphs.push({ duration: dur, delay, onUpdate: opts.onUpdate })
          }
          return null
        },
        waapi(el, keyframes, opts = {}) {
          const anim = run.waapi(el, keyframes, {
            ...opts,
            duration: ((opts.duration ?? sourceDuration) / sourceDuration) * targetDuration,
            delay: ((opts.delay ?? 0) / sourceDuration) * targetDuration,
          })
          if (anim) innerWaapis.push(anim)
          return anim
        },
        track(el, tracks, duration = sourceDuration, opts = {}) {
          const dur = Math.max(1, Number(duration) || sourceDuration)
          const ratio = dur / sourceDuration
          const scaledTracks = {}
          for (const [prop, fn] of Object.entries(tracks ?? {})) {
            if (typeof fn === "function") {
              scaledTracks[prop] = (ms) => fn((ms / (targetDuration * ratio)) * dur)
            }
          }
          return run.track(el, scaledTracks, targetDuration * ratio, {
            ...opts,
            delay: ((opts.delay ?? 0) / sourceDuration) * targetDuration,
          })
        },
        draw(el, opts = {}) {
          return run.draw(el, {
            ...opts,
            duration: ((opts.duration ?? sourceDuration) / sourceDuration) * targetDuration,
            delay: ((opts.delay ?? 0) / sourceDuration) * targetDuration,
          })
        },
      }
      sourceStory.animate(svg, proxy)
      if (innerMorphs.length > 0) {
        run.morph({
          duration: targetDuration,
          onUpdate(_progress, ms) {
            const mappedMs = (ms / targetDuration) * sourceDuration
            for (const m of innerMorphs) {
              const local = Math.max(0, Math.min(m.duration, mappedMs - m.delay))
              m.onUpdate(local / m.duration, local)
            }
          },
        })
      }
    },
  }
}

/**
 * Pure SVG string renderer for one navigation story at elapsed `ms`.
 * Used by Node raster verification without a browser; matches DOM `NAV_STORIES` output.
 */
export function renderNavMarkupAt(name, selectedSvg, ms, keysOverride = {}) {
  if (name === "home") {
    const m = selectedSvg.match(/(<path\b[^>]*\bd=")([^"]+)(")/)
    if (!m) throw changed("home")
    const nextD = homeDoor(m[2], valueAt(keysOverride.door ?? NAV_KEYS.door, ms))
    return nextD === m[2] ? selectedSvg : selectedSvg.replace(m[0], `${m[1]}${nextD}${m[3]}`)
  }

  if (name === "paper-plane-filled") {
    const m = selectedSvg.match(/(<path\b[^>]*\bd=")([^"]+)(")/)
    if (!m) throw changed("paper-plane-filled")
    const nextD = planeWings(
      m[2],
      valueAt(keysOverride.upperWing ?? NAV_KEYS.upperWing, ms),
      valueAt(keysOverride.lowerWing ?? NAV_KEYS.lowerWing, ms)
    )
    return nextD === m[2] ? selectedSvg : selectedSvg.replace(m[0], `${m[1]}${nextD}${m[3]}`)
  }

  if (name === "bell") {
    const clDeg = valueAt(keysOverride.clapper ?? NAV_KEYS.clapper, ms)
    const boDeg = valueAt(keysOverride.body ?? NAV_KEYS.body, ms)
    let foundBody = false
    let foundClapper = false
    const out = selectedSvg.replace(/<path\b([^>]*?)(\/?>)/g, (full, attrs, close) => {
      const d = attrs.match(/\bd="([^"]+)"/)?.[1] ?? ""
      const isBody = /z\s*$/i.test(d)
      if (isBody) foundBody = true
      else foundClapper = true
      const deg = isBody ? boDeg : clDeg
      const pivot = isBody ? "12 3" : "12 12"
      const cleaned = attrs.replace(/\s+transform="[^"]*"/g, "")
      if (deg === 0) return `<path${cleaned}${close}`
      return `<path${cleaned} transform="rotate(${num(deg)} ${pivot})"${close}`
    })
    if (!foundBody || !foundClapper) throw changed("bell")
    return out
  }

  if (name === "search") {
    const circleMatch = selectedSvg.match(/<circle\b([^>]*?)(\/?>)/)
    const pathMatch = selectedSvg.match(/<path\b([^>]*?)(\/?>)/)
    if (!circleMatch || !pathMatch) throw changed("search")
    const cx = Number(circleMatch[1].match(/\bcx="([^"]+)"/)?.[1])
    const cy = Number(circleMatch[1].match(/\bcy="([^"]+)"/)?.[1])
    const handleD = pathMatch[1].match(/\bd="([^"]+)"/)?.[1]
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) throw changed("search")
    const pivot = handleTip(handleD, cx, cy)
    const deg = valueAt(keysOverride.search ?? NAV_KEYS.search, ms)
    const tf = deg === 0 ? "" : ` transform="rotate(${num(deg)} ${num(pivot[0])} ${num(pivot[1])})"`
    return selectedSvg
      .replace(/<path\b([^>]*?)(\/?>)/, (_f, attrs, close) => `<path${attrs.replace(/\s+transform="[^"]*"/g, "")}${tf}${close}`)
      .replace(/<circle\b([^>]*?)(\/?>)/, (_f, attrs, close) => `<circle${attrs.replace(/\s+transform="[^"]*"/g, "")}${tf}${close}`)
  }

  throw new Error(`nav ${name}: unknown navigation story.`)
}

/** Selected-state glyph markup. Host applies this to the selected tab only. */
export function selectedMarkup(name, svg) {
  if (name === "home") return svg.replace('fill="none"', 'fill="currentColor"')
  if (name === "bell") return svg.replace(/<path (?=d="[^"]*Z")/i, '<path fill="currentColor" ')
  if (name === "search") return svg.replace('stroke-width="2"', 'stroke-width="2.75"')
  return svg
}
