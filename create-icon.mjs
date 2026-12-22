import { createElement, forwardRef } from "react"
import { isPositive, resolveIconStroke } from "./stroke.mjs"

const defaults = {
  viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round",
}

function component(name, render) {
  const Icon = forwardRef(function OpenIcon({
    size = 24, strokeWidth, absoluteStrokeWidth, children, rtl, ...props
  }, ref) {
    if (typeof strokeWidth === "number" && !Number.isFinite(strokeWidth)) strokeWidth = undefined
    const [attributes, content] = render(size, strokeWidth, absoluteStrokeWidth, rtl)
    if (children) content.push(children)
    for (const key of ["aria-label", "aria-labelledby", "role", "title"]) {
      if (!props[key]) delete props[key]
    }
    props.focusable ??= "false"
    if (!props.role) {
      if (props["aria-label"] || props["aria-labelledby"]) props.role = "img"
      else if (!children && !props.title) props["aria-hidden"] ??= true
    }
    return createElement("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      ...attributes, width: size, height: size, ...props, ref,
    }, ...content)
  })
  Icon.displayName = name
  return Icon
}

// Flat, single-master, non-directional strokes do not need the general
// renderer. Separate exports let bundlers discard it for these imports.
export function createSimpleIcon(name, [[, nodes]]) {
  return component(name, (size, stroke, absolute) => [
    { ...defaults, strokeWidth: resolveIconStroke(size, stroke ?? 2, absolute) },
    nodes.map(([tag, attrs]) => createElement(tag, attrs)),
  ])
}

// Each master contains [root attributes, nodes]. Only an omitted root uses
// the defaults: partial roots (e.g. a fill-only mark) must not inherit strokes.
export function createIcon(name, [master, compact], rtlEligible = false) {
  return component(name, (size, strokeWidth, absoluteStrokeWidth, rtl) => {
    const [root, nodes] = compact && isPositive(size) && size <= 16 ? compact : master
    const attributes = root ?? defaults
    const [minX, , width] = attributes.viewBox.trim().split(/[\s,]+/).map(Number)
    const native = Number(attributes.strokeWidth ?? 2)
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

    const svg = { ...attributes }
    if (attributes.strokeWidth != null) svg.strokeWidth = effective
    const content = nodes.map(renderNode)
    if (rtl === true && rtlEligible === true) {
      svg["data-rtl"] = "mirrored"
      const transform = `translate(${2 * minX + width} 0) scale(-1 1)`
      return [svg, [createElement("g", { transform }, ...content)]]
    }
    return [svg, content]
  })
}
