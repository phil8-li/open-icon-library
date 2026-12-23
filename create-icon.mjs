import { createElement, forwardRef } from "react"
import { isPositive, resolveIconStroke } from "./stroke.mjs"

const defaults = {
  xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", focusable: "false",
}

function component(name, render) {
  const Icon = forwardRef(({ size, strokeWidth, absoluteStrokeWidth, children, rtl, ...props }, ref) => {
    size = size?.trim ? size.trim() || 24 : size ?? 24
    if (typeof strokeWidth === "number" && strokeWidth * 0 !== 0) strokeWidth = undefined
    const [label, labelledBy, role, title, viewBox] = [
      "aria-label", "aria-labelledby", "role", "title", "viewBox", "focusable",
    ].map((key) => props[key]?.trim?.() || void delete props[key])
    if (!role) {
      if (label || labelledBy) props.role = "img"
      else if (!children && !title) props["aria-hidden"] ??= true
    }
    props.ref = ref
    return render(size, strokeWidth, absoluteStrokeWidth, rtl, props, children, viewBox)
  })
  Icon.displayName = name
  return Icon
}

// Flat, single-master, non-directional strokes do not need the general
// renderer. Separate exports let bundlers discard it for these imports.
export function createSimpleIcon(name, [[, nodes]]) {
  const baked = nodes.map(([tag, attrs]) => createElement(tag, attrs))
  return component(name, (size, stroke, absolute, _rtl, props, children, viewBox) =>
    createElement("svg", {
      ...defaults,
      width: size,
      height: size,
      strokeWidth: resolveIconStroke(size, stroke ?? 2, absolute, viewBox?.split(" ")[2]),
      ...props,
    }, ...(children ? [...baked, children] : baked))
  )
}

// Each master contains [root attributes, nodes]. Only an omitted root uses
// the defaults: partial roots (e.g. a fill-only mark) must not inherit strokes.
export function createIcon(name, [master, compact], rtlEligible = false) {
  const iconDefaults = { ...defaults, strokeWidth: "2" }
  const parseViewBox = (vb, fallback) => {
    if (typeof vb === "string") {
      const [x, y, w, h, extra] = vb.trim().split(/[\s,]+/).map(Number)
      if (extra === undefined && Number.isFinite(x + y) && isPositive(w) && isPositive(h)) return [x, w]
    }
    return fallback
  }
  const bake = ([root, nodes]) => {
    const attributes = root ? { xmlns: defaults.xmlns, focusable: "false", ...root } : iconDefaults
    const vb = parseViewBox(attributes.viewBox, [0, 24])
    const native = Number(attributes.strokeWidth ?? 2)
    const hasStroke = (list) => list.some(([, attrs, nested]) => attrs.strokeWidth != null || (nested && hasStroke(nested)))
    const baked = hasStroke(nodes) ? null : nodes.map(function el([tag, attrs, nested = []], key) {
      return createElement(tag, { ...attrs, key }, ...nested.map(el))
    })
    return { attributes, nodes, vb, native, baked }
  }
  const m0 = bake(master)
  const m1 = compact ? bake(compact) : null

  return component(name, (size, strokeWidth, absoluteStrokeWidth, rtl, props, children, viewBox) => {
    const { attributes, nodes, vb, native, baked } = m1 && isPositive(size) && size <= 16 ? m1 : m0
    const [minX, width] = viewBox ? parseViewBox(viewBox, vb) : vb
    const effective = resolveIconStroke(size, strokeWidth ?? native, absoluteStrokeWidth, width)

    function renderNode([tag, attrs, nested = []], key) {
      const node = { ...attrs, key }
      if (node.strokeWidth != null) {
        const weight = Number(node.strokeWidth)
        if (weight === native) node.strokeWidth = effective
        else if (isPositive(effective)) {
          const scaled = weight * (effective / native)
          if (Number.isFinite(scaled)) node.strokeWidth = scaled
        }
      }
      return createElement(tag, node, ...nested.map(renderNode))
    }

    const svg = { ...attributes, width: size, height: size }
    if (attributes.strokeWidth != null) svg.strokeWidth = effective
    let content = baked ?? nodes.map(renderNode)
    if (rtl === true && rtlEligible === true) {
      svg["data-rtl"] = "mirrored"
      const transform = `translate(${2 * minX + width} 0) scale(-1 1)`
      content = [createElement("g", { transform }, ...content)]
    }
    return createElement("svg", { ...svg, ...props }, ...(children ? [...content, children] : content))
  })
}
