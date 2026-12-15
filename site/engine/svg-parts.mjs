/**
 * SVG subpath splitter & part-wrapping helpers for inline SVG icon animation.
 * Keeps the rest frame pixel-identical to icons.json while exposing exact geometric parts.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

const PARAM_COUNTS = {
  M: 2, m: 2,
  L: 2, l: 2,
  H: 1, h: 1,
  V: 1, v: 1,
  C: 6, c: 6,
  S: 4, s: 4,
  Q: 4, q: 4,
  T: 2, t: 2,
  A: 7, a: 7,
  Z: 0, z: 0,
};

function fmt(n) {
  const r = Math.round(n * 1000) / 1000;
  return r === 0 ? "0" : String(r);
}

/**
 * Splits a compound SVG path `d` string at every `M`/`m` command into independent valid path `d` strings.
 * Accurately tracks current pen position across all SVG commands (including arc flag syntax) so relative `m`
 * subpaths become exact absolute `M` subpaths.
 */
export function splitPathD(d) {
  const str = d.trim();
  const len = str.length;
  let i = 0;

  const skipSep = () => {
    while (i < len && (str[i] === " " || str[i] === "\t" || str[i] === "\n" || str[i] === "\r" || str[i] === ",")) {
      i++;
    }
  };

  const readNumber = () => {
    skipSep();
    const start = i;
    if (i < len && (str[i] === "+" || str[i] === "-")) i++;
    let hasDigits = false;
    while (i < len && str[i] >= "0" && str[i] <= "9") {
      hasDigits = true;
      i++;
    }
    if (i < len && str[i] === ".") {
      i++;
      while (i < len && str[i] >= "0" && str[i] <= "9") {
        hasDigits = true;
        i++;
      }
    }
    if (!hasDigits) return null;
    if (i < len && (str[i] === "e" || str[i] === "E")) {
      i++;
      if (i < len && (str[i] === "+" || str[i] === "-")) i++;
      while (i < len && str[i] >= "0" && str[i] <= "9") i++;
    }
    return Number(str.slice(start, i));
  };

  const readFlag = () => {
    skipSep();
    if (i < len && (str[i] === "0" || str[i] === "1")) {
      return Number(str[i++]);
    }
    return null;
  };

  const subpaths = [];
  let current = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let cmd = null;

  const flush = () => {
    if (current.length) {
      subpaths.push(current.join(" "));
      current = [];
    }
  };

  while (i < len) {
    skipSep();
    if (i >= len) break;
    const ch = str[i];
    if ((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z")) {
      cmd = ch;
      i++;
    } else if (!cmd) {
      break;
    }

    const count = PARAM_COUNTS[cmd];
    if (count === undefined) break;

    if (count === 0) {
      current.push(cmd);
      cx = sx;
      cy = sy;
      cmd = null;
      continue;
    }

    if (cmd === "M" || cmd === "m") {
      flush();
      const x = readNumber();
      const y = readNumber();
      if (x === null || y === null) break;
      if (cmd === "m") {
        cx += x;
        cy += y;
      } else {
        cx = x;
        cy = y;
      }
      sx = cx;
      sy = cy;
      current.push(`M${fmt(cx)} ${fmt(cy)}`);
      cmd = cmd === "m" ? "l" : "L";
      continue;
    }

    const vals = [];
    if (cmd === "A" || cmd === "a") {
      vals.push(readNumber(), readNumber(), readNumber(), readFlag(), readFlag(), readNumber(), readNumber());
    } else {
      for (let k = 0; k < count; k++) vals.push(readNumber());
    }
    if (vals.some((v) => v === null || Number.isNaN(v))) break;

    // Emit command with exact values and update (cx, cy)
    current.push(`${cmd}${vals.map(fmt).join(" ")}`);
    switch (cmd) {
      case "L": cx = vals[0]; cy = vals[1]; break;
      case "l": cx += vals[0]; cy += vals[1]; break;
      case "H": cx = vals[0]; break;
      case "h": cx += vals[0]; break;
      case "V": cy = vals[0]; break;
      case "v": cy += vals[0]; break;
      case "C": cx = vals[4]; cy = vals[5]; break;
      case "c": cx += vals[4]; cy += vals[5]; break;
      case "S": cx = vals[2]; cy = vals[3]; break;
      case "s": cx += vals[2]; cy += vals[3]; break;
      case "Q": cx = vals[2]; cy = vals[3]; break;
      case "q": cx += vals[2]; cy += vals[3]; break;
      case "T": cx = vals[0]; cy = vals[1]; break;
      case "t": cx += vals[0]; cy += vals[1]; break;
      case "A": cx = vals[5]; cy = vals[6]; break;
      case "a": cx += vals[5]; cy += vals[6]; break;
    }
  }

  flush();
  return subpaths;
}

/**
 * Returns the primary container whose children are the icon's drawable shapes:
 * if an icon has a single Lucide wrapper `<g transform="...">` (and nothing else), returns that `<g>`
 * when `unwrap = true`; otherwise returns the `<svg>` itself.
 */
export function shapeContainer(svg, { unwrap = true } = {}) {
  if (!unwrap) return svg;
  const kids = [...svg.children].filter((el) => el.tagName.toLowerCase() !== "defs");
  if (kids.length === 1 && kids[0].tagName.toLowerCase() === "g") {
    return kids[0];
  }
  return svg;
}

/**
 * Replaces a `<path>` element with individual `<path>` elements for each `M`/`m` subpath,
 * copying all non-`d` attributes so the rendered output is 100% identical at rest.
 */
export function explodePath(pathEl) {
  const d = pathEl.getAttribute("d") || "";
  const parts = splitPathD(d);
  if (parts.length <= 1) return [pathEl];
  const parent = pathEl.parentNode;
  const created = parts.map((subD) => {
    const p = document.createElementNS(SVG_NS, "path");
    for (const attr of pathEl.attributes) {
      if (attr.name !== "d") p.setAttribute(attr.name, attr.value);
    }
    p.setAttribute("d", subD);
    parent.insertBefore(p, pathEl);
    return p;
  });
  pathEl.remove();
  return created;
}

/**
 * Wraps an array of sibling SVG elements (or all children of `parent`) in a `<g>` prepared
 * for viewBox-space transforms about `[ox, oy]`.
 */
export function wrapPart(elements, [ox, oy] = [12, 12]) {
  const list = Array.isArray(elements) ? elements.filter(Boolean) : [elements].filter(Boolean);
  if (!list.length) return null;
  const parent = list[0].parentNode;
  const g = document.createElementNS(SVG_NS, "g");
  g.dataset.fxPart = "true";
  g.style.transformBox = "view-box";
  g.style.transformOrigin = `${ox}px ${oy}px`;
  parent.insertBefore(g, list[0]);
  for (const el of list) g.appendChild(el);
  return g;
}

/** Wraps ALL drawable children of `<svg>` in a top-level `<g>` in clean `0 0 W H` viewBox coordinates. */
export function wrapWhole(svg, origin = [12, 12]) {
  const kids = [...svg.children].filter((el) => el.tagName.toLowerCase() !== "defs");
  return wrapPart(kids, origin);
}

/** Creates an added mark (`Rung 2`) inside `parent`, tagged `data-fx-extra="true"` for automatic cleanup. */
export function addExtra(parent, tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  el.dataset.fxExtra = "true";
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  parent.appendChild(el);
  return el;
}

let clipCounter = 0;

/** Adds an SVG `<clipPath>` to `<svg>` and returns its unique id. */
export function addClipRect(svg, x, y, width, height, rx = 0) {
  let defs = svg.querySelector("defs");
  if (!defs) {
    defs = document.createElementNS(SVG_NS, "defs");
    svg.insertBefore(defs, svg.firstChild);
  }
  const id = `oil_fx_clip_${++clipCounter}`;
  const cp = document.createElementNS(SVG_NS, "clipPath");
  cp.setAttribute("id", id);
  cp.dataset.fxExtra = "true";
  const rect = document.createElementNS(SVG_NS, "rect");
  rect.setAttribute("x", String(x));
  rect.setAttribute("y", String(y));
  rect.setAttribute("width", String(width));
  rect.setAttribute("height", String(height));
  if (rx) rect.setAttribute("rx", String(rx));
  cp.appendChild(rect);
  defs.appendChild(cp);
  return id;
}

/** Adds an SVG `<clipPath>` containing a `<path d="...">` and returns its unique id. */
export function addClipPath(svg, d) {
  let defs = svg.querySelector("defs");
  if (!defs) {
    defs = document.createElementNS(SVG_NS, "defs");
    svg.insertBefore(defs, svg.firstChild);
  }
  const id = `oil_fx_clip_${++clipCounter}`;
  const cp = document.createElementNS(SVG_NS, "clipPath");
  cp.setAttribute("id", id);
  cp.dataset.fxExtra = "true";
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", d);
  cp.appendChild(path);
  defs.appendChild(cp);
  return id;
}

/**
 * Adds a pure-flat SVG `<mask>` (white full-box base + optional child elements) to `<svg>` for geometric occlusion
 * storytelling (e.g., eclipse discs, shutter irises, blinking lids, sliding curtains). Returns `{ id, mask }`.
 */
export function addMask(svg, { x = -4, y = -4, width = 32, height = 32, baseFill = "white" } = {}) {
  let defs = svg.querySelector("defs");
  if (!defs) {
    defs = document.createElementNS(SVG_NS, "defs");
    svg.insertBefore(defs, svg.firstChild);
  }
  const id = `oil_fx_mask_${++clipCounter}`;
  const mask = document.createElementNS(SVG_NS, "mask");
  mask.setAttribute("id", id);
  mask.setAttribute("maskUnits", "userSpaceOnUse");
  mask.setAttribute("x", String(x));
  mask.setAttribute("y", String(y));
  mask.setAttribute("width", String(width));
  mask.setAttribute("height", String(height));
  mask.dataset.fxExtra = "true";
  const bg = document.createElementNS(SVG_NS, "rect");
  bg.setAttribute("x", String(x));
  bg.setAttribute("y", String(y));
  bg.setAttribute("width", String(width));
  bg.setAttribute("height", String(height));
  bg.setAttribute("fill", baseFill);
  mask.appendChild(bg);
  defs.appendChild(mask);
  return { id, mask };
}
