import contract from "./fixtures/contract-0.1.0.json" with { type: "json" }
import assert from "node:assert/strict"
import test from "node:test"
import { Children, createElement } from "react"
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }
import Search, { SearchIcon } from "@phil8-li/open-icon-library/icons/search"
import * as react from "@phil8-li/open-icon-library/react"
import { createIcon } from "../create-icon.mjs"

const render = (Icon, props = {}) => Icon.render(props, null).props
const rtlNames = [
  "arrow-left", "arrow-right", "arrow-up-right", "chat-collapse", "chat-expand", "chevron-left",
  "chevron-right", "columns-2", "content-quote", "corner-down-left", "corner-up-left", "disclosure-caret",
  "download-chevron", "external-link", "file-text", "layout-template", "panel-left", "panel-left-open",
  "panel-right", "panel-right-open", "paper-plane", "paper-plane-filled", "sign-in-door", "source-app-doc",
  "source-dashboard", "table-2", "ui-text-scale",
]

test("all individual modules expose the barrel components by reference", async () => {
  assert.deepEqual(icons.map(i => i.name).filter(id => contract.ids.includes(id)), contract.ids)
  assert.deepEqual(Object.keys(react).sort(), icons.flatMap(i => i.aliases).sort())
  assert.equal(Object.keys(react).filter(key => Object.hasOwn(contract.aliases, key)).length, 208)
  assert.equal(Search, SearchIcon)
  assert.equal(SearchIcon, react.Search)
  assert.equal(react.FolderTreeIcon, react.Folder)
  assert.deepEqual(Object.keys(react).filter(name => name.startsWith("Source")), [
    "SourceAppArtifactIcon", "SourceAppDocIcon", "SourceDashboardIcon", "SourceDiffIcon",
    "SourceExperimentIcon", "SourceLinkIcon", "SourceVisualizationIcon", "SourceWikiIcon",
  ])
  for (const { name, aliases } of icons) {
    const direct = await import(`@phil8-li/open-icon-library/icons/${name}`)
    assert.deepEqual(Object.keys(direct), ["default", ...aliases].sort())
    assert.equal(direct.default.displayName, name)
    for (const alias of aliases) {
      assert.equal(direct[alias], direct.default)
      assert.equal(react[alias], direct.default)
    }
  }
})

test("roots preserve native paint, including the absence of strokes on filled marks", () => {
  for (const { svg, name, aliases } of icons) {
    const root = svg.split(">")[0]
    const props = render(react[aliases[0]])
    for (const attr of ["viewBox", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill", "fill-opacity"]) {
      const native = root.match(new RegExp(` ${attr}="([^"]+)"`))?.[1]
      const key = attr.replace(/-(.)/g, (_, letter) => letter.toUpperCase())
      assert.equal(props[key], native && key === "strokeWidth" ? Number(native) : native, `${name}: ${key}`)
    }
  }
})

test("absolute strokes scale to each glyph's grid, not the nominal icon size", () => {
  for (const [Icon, grid] of [[react.TaskInlineCheckIcon, 12], [react.DownloadChevronIcon, 16],
    [react.SystemAppearanceIcon, 20], [Search, 24]]) {
    const props = render(Icon, { size: 16, strokeWidth: 2, absoluteStrokeWidth: true })
    assert.equal(props.strokeWidth, 2 * grid / 16)
    assert.equal(props.viewBox, `0 0 ${grid} ${grid}`)
    for (const strokeWidth of [NaN, Infinity, -Infinity]) {
      assert.equal(render(Icon, { strokeWidth }).strokeWidth, render(Icon).strokeWidth)
    }
    for (const size of [0, -1, true, false, "16px", "1em", NaN, Infinity]) {
      assert.equal(render(Icon, { size, strokeWidth: 2, absoluteStrokeWidth: true }).strokeWidth, 2)
    }
  }
})

test("only positive sizes through 16 select compact masters", () => {
  for (const Icon of [react.ThumbsUp, react.ThumbsDown]) {
    const paths = size => Children.count(render(Icon, { size }).children.props.children)
    for (const size of [1, 12, "16", 16]) assert.equal(paths(size), 1)
    for (const size of [16.1, 24, 0, -1, "", "   ", null, undefined, false, true, Infinity, NaN, "1em", "16px"]) {
      assert.equal(paths(size), 2, String(size))
    }
  }
})

test("nested stroke overrides stay finite and preserve CSS lengths", () => {
  for (const Icon of [react.ThumbsUp, react.ThumbsDown, react.Paperclip]) {
    for (const size of [12, 24]) {
      for (const strokeWidth of ["var(--weight)", "1.5px", "1em", "", 1.5]) {
        const props = render(Icon, { size, strokeWidth, absoluteStrokeWidth: true })
        const expected = strokeWidth === 1.5 ? 1.5 * 24 / size : strokeWidth
        assert.equal(props.strokeWidth, expected)
        assert.equal(props.children.props.strokeWidth, expected)
      }
    }
  }
  const Mixed = createIcon("mixed", [[null, [["path", { strokeWidth: "1" }]]]])
  assert.equal(render(Mixed, { strokeWidth: "var(--weight)" }).children.props.strokeWidth, "1")
  assert.equal(render(Mixed, { strokeWidth: 3 }).children.props.strokeWidth, 1.5)
})

test("decorative defaults ignore empty accessible names and respect consumer overrides", () => {
  for (const Icon of [Search, react.ArrowRight]) {
    for (const empty of [undefined, null, ""]) {
      for (const children of [undefined, null, false, ""]) {
        const props = render(Icon, { "aria-label": empty, "aria-labelledby": empty, title: empty, role: empty, children })
        assert.equal(props["aria-hidden"], true)
        assert.equal(props.focusable, "false")
        assert.equal(props.role, undefined)
      }
    }
    for (const attr of ["aria-label", "aria-labelledby"]) {
      const props = render(Icon, { [attr]: "search", role: "" })
      assert.equal(props.role, "img")
      assert.equal(props.focusable, "false")
      assert.equal(props["aria-hidden"], undefined)
    }
    for (const props of [{ title: "Search" }, { role: "presentation" }, { children: createElement("title", null, "Search") }]) {
      assert.equal(render(Icon, props)["aria-hidden"], undefined)
    }
    assert.equal(render(Icon, { "aria-hidden": false })["aria-hidden"], false)
    assert.equal(render(Icon, { "aria-label": "Search", role: "button" }).role, "button")
    assert.equal(render(Icon, { focusable: "true" }).focusable, "true")
  }
})

test("mirroring is opt-in, restricted to the directional set and stable in Node", () => {
  assert.deepEqual(icons.filter(icon => icon.rtl && contract.ids.includes(icon.name)).map(icon => icon.name), rtlNames)
  const style = { transform: "rotate(10deg)" }
  for (const { name, aliases, rtl } of icons) {
    const Icon = react[aliases[0]]
    const options = { style, className: "icon" }
    const ltr = render(Icon, options)
    assert.equal(ltr["data-rtl"], undefined)
    assert.deepEqual(render(Icon, { ...options, rtl: false }), ltr)
    assert.deepEqual(render(Icon, { ...options, rtl: "true" }), ltr)
    const mirrored = render(Icon, { ...options, rtl: true })
    assert.deepEqual(render(Icon, { ...options, rtl: true }), mirrored)
    assert.ok(!("rtl" in mirrored))
    if (!(contract.ids.includes(name) ? rtlNames.includes(name) : rtl)) {
      assert.equal(rtl, undefined)
      assert.deepEqual(mirrored, ltr)
      continue
    }
    assert.equal(mirrored.style, style)
    assert.equal(mirrored.className, "icon")
    assert.equal(mirrored["data-rtl"], "mirrored")
    assert.equal(mirrored.children.type, "g")
    const [minX, , width] = ltr.viewBox.split(" ").map(Number)
    assert.equal(mirrored.children.props.transform, `translate(${2 * minX + width} 0) scale(-1 1)`)
    assert.deepEqual(mirrored.children.props.children, ltr.children)
  }
  const Offset = createIcon("offset", [[{ viewBox: "174 162 910 910" }, [["path", {}]]]], true)
  assert.equal(render(Offset, { rtl: true }).children.props.transform, "translate(1258 0) scale(-1 1)")
})

test("additional children are siblings, outside any mirror transform", () => {
  const title = createElement("title", null, "Next")
  const children = render(Search, { children: title }).children
  assert.deepEqual(children.map(child => child.type), ["path", "circle", "title"])
  assert.equal(render(react.ArrowRight, { rtl: true, children: title }).children[1], title)
})
