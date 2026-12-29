/**
 * Open Icon Library stories — category: drawing ({{groupCount}} icons).
 * Pure-flat monochrome ink storytelling (@matteodotsui standard, L-19, L-20, L-33, L-36, L-59..L-62):
 * - Zero scale() on stroked shapes; zero glass, 3D shading, glows, or gradients
 * - Exact SVG geometry, true directional flow, coupled sub-parts, and calm "Ma" beats
 */

import {
  EASES,
  SPRINGS,
  addClipPath,
  addClipRect,
  addExtra,
  breathe,
  closedLoopTrace,
  explodePath,
  lerp,
  lunge,
  settle,
  shapeContainer,
  wrapPart,
} from "../story-builders.mjs";

/** Piecewise timeline `[[ms, value, ease?], ...]`; each segment eases with its own curve (default inOut). */
function timeline(points) {
  return (ms) => {
    if (ms <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      const [t, v, ease = "inOut"] = points[i];
      if (ms <= t) {
        const [t0, v0] = points[i - 1];
        const e = EASES[ease] ?? EASES.inOut;
        return v0 + (v - v0) * e((ms - t0) / (t - t0 || 1));
      }
    }
    return points[points.length - 1][1];
  };
}

/**
 * Show only the `[a, b]` fraction of a stroked path (0 = path start, 1 = path end) on the story clock.
 * `span(ms)` returns `[a, b]`; `[0, 1]` clears the dash so frame 0 and the end are the untouched glyph.
 * A stroke can retract toward the end that stays (root, corner, left edge) and redraw from it without
 * ever blanking, and a diagonal can grow outward from a retained centre span.
 */
function strokeSpan(el, ctx, span, { duration, delay = 0 } = {}) {
  if (!el || typeof el.getTotalLength !== "function") return;
  const L = el.getTotalLength();
  if (!L || !Number.isFinite(L)) return;
  const clear = () => {
    el.style.strokeDasharray = "";
    el.style.strokeDashoffset = "";
  };
  ctx.cleanups.push(clear);
  ctx.morph({
    duration,
    delay,
    onUpdate(_u, ms) {
      const [a, b] = span(ms);
      if (a <= 1e-3 && b >= 1 - 1e-3) return clear();
      const len = Math.max(0.01, (b - a) * L);
      el.style.strokeDasharray = `${len.toFixed(3)} ${(L + 4).toFixed(3)}`;
      el.style.strokeDashoffset = `${(-a * L).toFixed(3)}`;
    },
  });
}

/** True when the path's start point is nearer `[x, y]` than its end point. */
function startsNear(el, [x, y]) {
  const L = el.getTotalLength();
  const p0 = el.getPointAtLength(0);
  const p1 = el.getPointAtLength(L);
  return Math.hypot(p0.x - x, p0.y - y) <= Math.hypot(p1.x - x, p1.y - y);
}

/** Number of `M`/`m` subpaths in a path's `d`. */
function splitPathCount(el) {
  return ((el.getAttribute("d") || "").match(/[Mm]/g) || []).length;
}

/**
 * Cancel X drawn outward from its centre (x, circle-x, file-x-2): both diagonals contract to a retained
 * centred span (`keepU` grid units) so a small X stays on screen, then each grows back out to its ends,
 * the second 110 ms after the first.
 */
function crossFromCentre(s1, s2, ctx, { keepU = 4, duration = 600 } = {}) {
  [s1, s2].forEach((s, i) => {
    if (!s || typeof s.getTotalLength !== "function") return;
    const a0 = 0.5 - Math.min(0.9, keepU / s.getTotalLength()) / 2;
    const start = i === 0 ? 125 : 235;
    const a = timeline([[0, 0], [110, a0, "out"], [start, a0], [start + 200, 0, "out"]]);
    strokeSpan(s, ctx, (ms) => [a(ms), 1 - a(ms)], { duration });
  });
}

/** Pure-flat commit fill: the node's own counter fills solid (outline → solid node), holds, and empties. */
function fillNode(parent, node, ctx, { at, duration }) {
  const cx = Number(node.getAttribute("cx"));
  const cy = Number(node.getAttribute("cy"));
  const r = Number(node.getAttribute("r"));
  const sw = parseFloat(getComputedStyle(node).strokeWidth) || 2;
  const full = r - sw / 2 + 0.1;
  const dot = addExtra(parent, "circle", { cx, cy, r: 0, fill: "currentColor", stroke: "none" });
  const k = timeline([[at, 0], [at + 90, 1, "out"], [at + 170, 1], [at + 300, 0]]);
  ctx.morph({
    duration,
    onUpdate(_u, ms) {
      const v = k(ms);
      dot.setAttribute("r", v <= 0.01 ? "0" : (full * v).toFixed(3));
    },
  });
}

/**
 * Re-strike a checkmark without ever blanking it (L-33, L-61):
 * the downstroke, the turn and the start of the rise (at least 56% of the path) stay on screen; the
 * rest of the upstroke retracts toward the corner, the nib pauses 25 ms, then strikes up again to the tip. Driven by the
 * visible dash length (offset stays 0), so the tick is a tick in every frame and frame 0 is rest.
 */
function tickCheckStroke(pathEl, ctx, { duration = 640, delay = 0, cornerRatio = 0.315 } = {}) {
  if (!pathEl || typeof pathEl.getTotalLength !== "function") return null;
  const L = pathEl.getTotalLength();
  if (!L || !Number.isFinite(L)) return null;
  // Keep at least 56% so the rounded turn and the start of the rise stay: an elbow, never a bare slash.
  const keep = L * Math.max(cornerRatio, 0.56);
  const tail = L + 4;
  ctx.cleanups.push(() => {
    pathEl.style.strokeDasharray = "";
    pathEl.style.strokeDashoffset = "";
  });
  const retractEnd = Math.min(0.2, 110 / duration);
  const pivotEnd = retractEnd + Math.min(0.06, 25 / duration);
  const upEnd = Math.min(0.8, pivotEnd + 300 / duration);
  const steps = Math.max(28, Math.round(duration / 12));
  const offsets = new Set([0, retractEnd, pivotEnd, upEnd, 1]);
  for (let i = 1; i < steps; i++) offsets.add(i / steps);
  const frames = [...offsets].sort((x, y) => x - y).map((u) => {
    let vis;
    if (u <= retractEnd) vis = lerp(L, keep, EASES.inOut(u / retractEnd));
    else if (u <= pivotEnd) vis = keep;
    else if (u <= upEnd) vis = lerp(keep, L, EASES.out((u - pivotEnd) / (upEnd - pivotEnd)));
    else vis = L;
    return { offset: u, strokeDasharray: `${vis.toFixed(2)} ${tail.toFixed(2)}`, strokeDashoffset: "0" };
  });
  return ctx.waapi(pathEl, frames, { duration, delay, easing: "linear", fill: "both" });
}

/**
 * Bar chart sequential rise from a held baseline (L-19, L-24, L-33, L-36, L-61):
 * Shared by bar-chart-3, source-dashboard, and source-visualization (identical path coordinates 3..21).
 * Clips cleanly along y=21.0 inside the held baseline stroke so bars rise at 100% constant stroke weight
 * and breathe calmly at the full chart silhouette.
 */
function animateBarChart3(svg, ctx) {
  const orig = svg.querySelector("path");
  if (!orig) return;
  orig.style.opacity = "0";

  // Held baseline at y=21 (inherits stroke-width from <svg>: 2 on bar-chart-3, 1.8 on source-*)
  addExtra(svg, "path", { d: "M3 21H21", fill: "none", stroke: "currentColor" });

  // Clip ends cleanly at y=21.0 (centered inside baseline stroke; covers both 0..24 and -1.77..25.77 viewBoxes)
  const clipId = addClipRect(svg, -2, -2, 28, 23);
  const stage = addExtra(svg, "g", { "clip-path": `url(#${clipId})` });

  // The chart re-measures from its CURRENT values (frame 0 = rest; the old rise-from-zero blanked
  // 78% of the glyph on hover): each bar dips toward the baseline and climbs back, left to right.
  const bars = [
    { d: "M3 21V12c0-.7.3-1 1-1h5v10", dip: 4.5, at: 0 },
    { d: "M9 21V4c0-.7.3-1 1-1h4c.7 0 1 .3 1 1v17", dip: 8, at: 70 },
    { d: "M15 21V7h5c.7 0 1 .3 1 1v13", dip: 6, at: 140 },
  ];

  for (const b of bars) {
    const g = addExtra(stage, "g");
    g.style.transformBox = "view-box";
    g.style.transformOrigin = "12px 21px";
    addExtra(g, "path", { d: b.d, fill: "none", stroke: "currentColor" });
    ctx.track(
      g,
      { y: lunge(b.dip, { at: b.at, anticipate: 0, out: 130, hold: 40, ease: "inOut", spring: SPRINGS.firm, backWithin: 420 }) },
      840
    );
  }
}

/**
 * Pure-flat commit dot pulse inside a git node circle (L-59, L-61):
 * Blooms softly as a branch/merge path docks, holds a calm Ma beat, and recedes cleanly.
 */
function pulseNodeDot(parent, cx, cy, maxR, ctx, { at, out = 110, hold = 170, back = 180, duration = 840 }) {
  const dot = addExtra(parent, "circle", {
    cx,
    cy,
    r: "0",
    fill: "currentColor",
    stroke: "none",
  });
  const curve = breathe(maxR, { at, out, hold, back });
  ctx.morph({
    duration,
    onUpdate(_u, elapsed) {
      const r = curve(elapsed);
      dot.setAttribute("r", r <= 0.02 ? "0" : r.toFixed(2));
    },
  });
}
