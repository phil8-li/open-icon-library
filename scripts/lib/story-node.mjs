import { parseXml } from "../audit-icons.mjs"
import { StoryRun } from "../../site/engine/player.mjs"

export class Node {
  constructor(tagName, attrs = {}) { Object.assign(this, { tagName, attrs: { ...attrs }, children: [], style: {}, dataset: {}, parent: null }) }
  setAttribute(key, value) { this.attrs[key] = String(value) }
  getAttribute(key) { return this.attrs[key] ?? null }
  get firstChild() { return this.children[0] ?? null }
  appendChild(node) { return this.insertBefore(node, null) }
  insertBefore(node, before) {
    if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1)
    this.children.splice(before ? this.children.indexOf(before) : this.children.length, 0, node)
    node.parent = this
    return node
  }
  cloneNode(deep) {
    const copy = new Node(this.tagName, this.attrs)
    Object.assign(copy.style, this.style)
    if (deep) for (const child of this.children) copy.appendChild(child.cloneNode(true))
    return copy
  }
  get parentNode() { return this.parent }
  get attributes() { return Object.entries(this.attrs).map(([name, value]) => ({ name, value })) }
  removeAttribute(key) { delete this.attrs[key] }
  remove() {
    if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1)
    this.parent = null
  }
  matches(selector) { return selector === "*" || selector.split(",").includes(this.tagName) }
  querySelectorAll(selector) {
    return this.children.flatMap(child => [
      ...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector),
    ])
  }
  querySelector(selector) {
    const [tag, child] = selector.split(" ")
    if (tag.startsWith("#")) return this.children.flatMap(n => n.children).find(n => n.attrs.id === tag.slice(1))?.querySelector(child)
    return this.querySelectorAll(tag)[0] ?? null
  }
  // Geometry only drives placement here. These tests inspect the animation calls.
  getBBox() { return { x: 2, y: 2, width: 20, height: 20 } }
  getTotalLength() { return 20 }
  getPointAtLength(x) { return { x, y: x } }
}

export function withStoryDOM(play) {
  const globals = {
    document: { createElementNS: (_, tag) => new Node(tag) },
    getComputedStyle: node => node.attrs,
    DOMMatrix: class {},
    DOMPoint: class {
      constructor(x, y) { Object.assign(this, { x, y }) }
      matrixTransform() { return this }
    },
  }
  const saved = Object.getOwnPropertyDescriptors(globalThis)
  try {
    Object.assign(globalThis, globals)
    return play()
  } finally {
    for (const key of Object.keys(globals)) {
      if (saved[key]) Object.defineProperty(globalThis, key, saved[key])
      else delete globalThis[key]
    }
  }
}

export function element({ tag, attrs, children }) {
  const node = new Node(tag, attrs)
  for (const child of children) node.appendChild(element(child))
  return node
}

// Use the player's own track sampling and drawing modes. The mock replaces only the DOM clock.
export function playStory(story, svg, record = false) {
  const original = element(parseXml(svg))
  const results = []
  for (const run of storyRuns(story, original)) {
    const effects = []
    run.waapi = (node, frames, options) => {
      if (record) effects.push([node, frames, options])
    }
    story.animate(run.stageSvg, run)
    const pose = node => [node.tagName, node.attrs, node.style, node.children.map(pose)]
    const poses = []
    const steps = Math.ceil(run.duration * 60 / 1000)
    for (let i = 0; i <= steps; i++) {
      run.renderAt(run.duration * i / steps)
      if (record && (i === 0 || run.morphs.length)) poses.push(JSON.stringify(pose(run.stageSvg)))
    }
    if (record) {
      const nodes = run.stageSvg.querySelectorAll("*")
      results.push([run.duration, run.holds, effects.map(([node, frames, options]) =>
        [nodes.indexOf(node), node.tagName, frames, options]), poses])
    }
  }
  return results
}

export function* storyRuns(story, original) {
  for (const trigger of ["hover", "click", "manual"]) for (const reducedMotion of [false, true]) {
    const run = new StoryRun(null, original, story)
    Object.assign(run, { trigger, reducedMotion })
    yield run
  }
}
