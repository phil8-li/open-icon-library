/** Open Icon Library stories — category: tools ({{groupCount}} icons). */
/**
 * Authored icon animation stories for the tools & media category in @phil8-li/open-icon-library.
 * Built strictly on the icon-animation skill (Story -> Clarity -> Delight; pure-flat monochrome ink,
 * zero stroke scaling, coupled 2-body springs, calm "Ma" beat holds — L-34, L-45, L-52, L-59..L-62).
 */

import {
  EASES,
  SPRINGS,
  addClipPath,
  addClipRect,
  addExtra,
  addMask,
  breathe,
  clamp01,
  explodePath,
  keys,
  lerp,
  lunge,
  settle,
  shapeContainer,
  swing,
  wrapPart,
  wrapWhole,
} from "../story-builders.mjs";

/** Build a polyline SVG `d` string tracing `pointAt(s)` from `0` to `endS`. */
function traceCurveD(pointAt, endS, samples = 14) {
  if (endS <= 0.004) return "";
  const n = Math.max(2, Math.ceil(samples * endS));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = pointAt((endS * i) / n);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Point on `el`'s outline (sampled along its length, mapped through every ancestor `transform`
 * up to the <svg>, i.e. into viewBox units) that maximises `score(x, y)`. Lets a story read a tip,
 * nib or grip from the glyph instead of hard-coding it, so it survives redraws.
 */
function extremePoint(el, score, samples = 240) {
  if (!el || typeof el.getTotalLength !== "function") return null;
  let m = new DOMMatrix();
  for (let n = el; n && n.tagName && n.tagName.toLowerCase() !== "svg"; n = n.parentNode) {
    const t = n.transform && n.transform.baseVal && n.transform.baseVal.consolidate();
    if (t) m = DOMMatrix.fromMatrix(t.matrix).multiply(m);
  }
  const L = el.getTotalLength();
  let best = null;
  let bestS = -Infinity;
  for (let i = 0; i <= samples; i++) {
    const q = el.getPointAtLength((L * i) / samples);
    const p = new DOMPoint(q.x, q.y).matrixTransform(m);
    const sc = score(p.x, p.y);
    if (sc > bestS) {
      bestS = sc;
      best = [p.x, p.y];
    }
  }
  return best;
}

/**
 * Shared by `play` and `play-circle`: the triangle nudges forward while a flat fill copy of its own
 * path sweeps in from the back edge (clip read from the triangle's bbox), holds full, then runs out
 * ahead as the triangle springs home. Smooth in/out eases keep every 10 ms step small (no pop).
 */
function animatePlayFill(svg, ctx, { select, travel, duration }) {
  const c = shapeContainer(svg);
  const tri = select(c);
  if (!tri) return;
  const b = tri.getBBox();
  const x0 = b.x - 1.2;
  const x1 = b.x + b.width + 1.2;
  const clipId = addClipRect(svg, x0, b.y - 1.2, 0, b.height + 2.4);
  const clipRect = svg.querySelector(`#${clipId} rect`);
  const fillClone = addExtra(c, "path", {
    d: tri.getAttribute("d") || "",
    fill: "currentColor",
    stroke: "none",
    "clip-path": `url(#${clipId})`,
  });
  c.insertBefore(fillClone, tri);

  const group = wrapPart([fillClone, tri], [12, 12]);
  ctx.track(group, { x: lunge(travel, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, duration);

  ctx.morph({
    duration,
    onUpdate(_, ms) {
      let x = x0;
      let w = 0;
      if (ms < 200) {
        w = (x1 - x0) * EASES.inOut(ms / 200);
      } else if (ms < 340) {
        w = x1 - x0;
      } else if (ms < 560) {
        x = lerp(x0, x1, EASES.inOut((ms - 340) / 220));
        w = x1 - x;
      }
      clipRect.setAttribute("x", x.toFixed(3));
      clipRect.setAttribute("width", Math.max(0, w).toFixed(3));
    },
  });
}
