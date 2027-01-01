/**
 * Open Icon Library stories — category: drawing (27 icons).
 * Pure-flat monochrome ink storytelling (flat-ink standard, L-19, L-20, L-33, L-36, L-59..L-62):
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

export const STORIES = {
  ...{
  // 7. at-sign
  "at-sign": {
    rung: 3,
    motionClass: "drawing",
    means: "an at-sign: a continuous address loop wrapping the core",
    says: "The inner rounded core holds rock steady while the outer stroke draws back from its tail round the loop toward the stem, pauses, and writes itself out again to the tail.",
    whyRung: "A typographic loop with no joints is told by its own pen path: the stem and 70% of the loop always stay (no blank, no lone dot), and the loop is rewritten in writing order from stem to tail.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const loop = c.querySelector("path");
      if (!loop) return;
      const b = timeline([[0, 1], [150, 0.7, "out"], [190, 0.7], [470, 1, "inOut"]]);
      strokeSpan(loop, ctx, (ms) => [0, b(ms)], { duration: 640 });
    },
  },
  },

  ...{
  // 8. bar-chart-3 (baseline held, 3 bars rise sequentially bottom-to-top, L-19/L-24/L-36/L-61)
  "bar-chart-3": {
    rung: 1,
    motionClass: "drawing",
    means: "a bar chart: its values update",
    says: "The baseline holds steady while each bar dips toward it and climbs back to its value, left to right, settling calmly.",
    whyRung: "Each bar rises whole from behind a static clip along the baseline at constant stroke weight (L-19, L-33, L-36).",
    holds: false,
    duration: 840,
    animate: animateBarChart3,
  },
  },

  ...{
  // 14. brain-circuit (brain holds whole; cortical fold sparks midline, crisp neural pulses sweep all 4 traces, split at (16,8), and fire all 4 outer nodes with a calm Ma apex beat)
  "brain-circuit": {
    rung: 2,
    motionClass: "drawing",
    means: "a neural circuit: impulses fire outward from the brain into its nodes",
    says: "The brain holds whole while a cortical spark launches flat neural pulses outward along the circuit paths, splitting at the junction to fire all four terminal nodes with a calm apex beat.",
    whyRung: "Impulses ignite inside the cortex, sweep visibly outward along each trace with crisp flat pulse beads, split physically at the real T-junction, and hold a calm Ma beat across all four fired terminals (L-09, L-46, L-59, L-61).",
    holds: false,
    duration: 900,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const circles = [...svg.querySelectorAll("circle")];
      // paths[1]: inner cortical fold (9,13) -> (12,9) feeding the midline
      // paths[7]: M12 8h8 -> circles[3] (20,8)
      // paths[5]: M12 13h4 -> circles[0] (16,13)
      // paths[8]: M16 8V5a2 2 0 0 1 2-2 -> circles[1] (18,3) [splits physically at T-junction (16,8)]
      // paths[6]: M12 18h6a2 2 0 0 1 2 2v1 -> circles[2] (20,21)
      const foldEl = paths[1];
      const foldLen = foldEl && typeof foldEl.getTotalLength === "function" ? foldEl.getTotalLength() : 0;
      const foldDot = foldLen
        ? addExtra(svg, "circle", { cx: "9", cy: "13", r: "0", fill: "currentColor", stroke: "none" })
        : null;

      const routes = [
        { el: paths[7], node: circles[3], rStart: 20, rEnd: 100, dStart: 115, dEnd: 385 },
        { el: paths[5], node: circles[0], rStart: 55, rEnd: 130, dStart: 145, dEnd: 345 },
        { el: paths[8], node: circles[1], rStart: 80, rEnd: 160, dStart: 240, dEnd: 465 },
        { el: paths[6], node: circles[2], rStart: 100, rEnd: 185, dStart: 200, dEnd: 515 },
      ]
        .filter((r) => r.el && typeof r.el.getTotalLength === "function")
        .map((r) => {
          const len = r.el.getTotalLength();
          const endPt = r.el.getPointAtLength(len);
          return {
            ...r,
            len,
            endPt,
            dot: addExtra(svg, "circle", {
              cx: endPt.x.toFixed(2),
              cy: endPt.y.toFixed(2),
              r: "0",
              fill: "currentColor",
              stroke: "none",
            }),
          };
        });

      if (!routes.length) return;

      ctx.cleanups.push(() => {
        if (foldEl) {
          foldEl.style.strokeDasharray = "";
          foldEl.style.strokeDashoffset = "";
          foldEl.style.opacity = "";
        }
        for (const r of routes) {
          r.el.style.strokeDasharray = "";
          r.el.style.strokeDashoffset = "";
          r.el.style.opacity = "";
          if (r.node) r.node.style.opacity = "";
        }
      });

      const holdUntil = 720;
      const settleEnd = 890;

      ctx.morph({
        duration: 900,
        onUpdate(_u, ms) {
          // 1. Cortical fold sparks into midline (9,13) -> (12,9)
          if (foldEl && foldLen && foldDot) {
            if (ms <= 0 || ms >= 265) {
              foldEl.style.strokeDasharray = "";
              foldEl.style.strokeDashoffset = "";
              foldEl.style.opacity = "1";
              foldDot.setAttribute("r", "0");
            } else if (ms < 70) {
              const k = EASES.out(ms / 70);
              foldEl.style.opacity = "1";
              foldEl.style.strokeDasharray = `${foldLen} ${foldLen + 6}`;
              foldEl.style.strokeDashoffset = `${(-foldLen * k).toFixed(2)}`;
              foldDot.setAttribute("r", "0");
            } else if (ms < 85) {
              foldEl.style.opacity = "0";
              foldDot.setAttribute("r", "0");
            } else {
              const p = EASES.soft((ms - 85) / (265 - 85));
              foldEl.style.opacity = "1";
              foldEl.style.strokeDasharray = `${foldLen} ${foldLen + 6}`;
              foldEl.style.strokeDashoffset = `${(foldLen * (1 - p)).toFixed(2)}`;
              const pt = foldEl.getPointAtLength(p * foldLen);
              const rad = p > 0.8 ? lerp(1.55, 0, (p - 0.8) / 0.2) : 1.55;
              foldDot.setAttribute("cx", pt.x.toFixed(2));
              foldDot.setAttribute("cy", pt.y.toFixed(2));
              foldDot.setAttribute("r", rad.toFixed(2));
            }
          }

          // 2. Circuit traces sweep outward and fire outer terminal nodes
          for (const r of routes) {
            if (ms <= r.rStart || ms >= settleEnd) {
              r.el.style.strokeDasharray = "";
              r.el.style.strokeDashoffset = "";
              r.el.style.opacity = "1";
              if (r.node) r.node.style.opacity = "1";
              r.dot.setAttribute("r", "0");
              continue;
            }
            if (ms < r.rEnd) {
              const k = EASES.out((ms - r.rStart) / (r.rEnd - r.rStart));
              r.el.style.opacity = "1";
              r.el.style.strokeDasharray = `${r.len} ${r.len + 6}`;
              r.el.style.strokeDashoffset = `${(-r.len * k).toFixed(2)}`;
              if (r.node) r.node.style.opacity = (1 - k).toFixed(3);
              r.dot.setAttribute("r", "0");
            } else if (ms < r.dStart) {
              r.el.style.opacity = "0";
              if (r.node) r.node.style.opacity = "0";
              r.dot.setAttribute("r", "0");
            } else if (ms < r.dEnd) {
              const p = EASES.soft((ms - r.dStart) / (r.dEnd - r.dStart));
              r.el.style.opacity = "1";
              r.el.style.strokeDasharray = `${r.len} ${r.len + 6}`;
              r.el.style.strokeDashoffset = `${(r.len * (1 - p)).toFixed(2)}`;
              const pt = r.el.getPointAtLength(p * r.len);
              const rad = p < 0.14 ? lerp(1.1, 1.95, p / 0.14) : 1.95;
              r.dot.setAttribute("cx", pt.x.toFixed(2));
              r.dot.setAttribute("cy", pt.y.toFixed(2));
              r.dot.setAttribute("r", rad.toFixed(2));
              if (r.node) {
                r.node.style.opacity = p > 0.88 ? ((p - 0.88) / 0.12).toFixed(3) : "0";
              }
            } else {
              // Fired terminal node: crisp pop -> calm Ma apex beat -> smooth settle onto resting node
              r.el.style.strokeDasharray = "";
              r.el.style.strokeDashoffset = "";
              r.el.style.opacity = "1";
              if (r.node) r.node.style.opacity = "1";
              r.dot.setAttribute("cx", r.endPt.x.toFixed(2));
              r.dot.setAttribute("cy", r.endPt.y.toFixed(2));
              const popEnd = r.dEnd + 85;
              if (ms < popEnd) {
                const k = (ms - r.dEnd) / 85;
                const rad =
                  k < 0.45
                    ? lerp(1.95, 2.38, EASES.out(k / 0.45))
                    : lerp(2.38, 2.15, EASES.soft((k - 0.45) / 0.55));
                r.dot.setAttribute("r", rad.toFixed(2));
              } else if (ms <= holdUntil) {
                r.dot.setAttribute("r", "2.15");
              } else {
                const k = EASES.out((ms - holdUntil) / (settleEnd - holdUntil));
                const rad = lerp(2.15, 0, k);
                r.dot.setAttribute("r", rad <= 0.02 ? "0" : rad.toFixed(2));
              }
            }
          }
        },
      });
    },
  },
  },

  ...{
  // 19. check (calligraphic two-beat tick: downstroke -> nib pivot -> confident upstroke -> Ma)
  check: {
    rung: 3,
    motionClass: "drawing",
    means: "a checkmark: a hand-drawn confirmation tick",
    says: "The downstroke, the turn and most of the rise stay while the tip draws back a little, the nib pauses, and it strikes up again to the tip.",
    whyRung: "Ticking is a drawing act; re-striking only the upstroke keeps the tick legible in every frame (no blank frame) while showing the confident second beat.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      tickCheckStroke(svg.querySelector("path"), ctx, { duration: 620, cornerRatio: 0.78 });
    },
  },
  },

  ...{
  // 29. circle-x (outer ring holds; two X diagonals cross sequentially without rotating)
  "circle-x": {
    rung: 3,
    motionClass: "drawing",
    means: "a cancel circle: an X crossed inside a ring",
    says: "Both X strokes pull in to a small centred X, then strike back out one after the other, and each blow pushes the ring down its own diagonal.",
    whyRung: "Crossing something out takes two strokes. The ring is what is struck: it gives way along each stroke and comes back, and a readable 5u X stays in every frame.",
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const ringEl = c.querySelector("circle");
      const [s1, s2] = explodePath(c.querySelector("path"));
      crossFromCentre(s1, s2, ctx, { keepU: 5, duration: 620 });
      if (!ringEl) return;
      const ring = wrapPart(ringEl, [12, 12]);
      ctx.track(
        ring,
        {
          x: timeline([[0, 0], [130, 0], [240, 0.5], [350, -0.5], [530, 0]]),
          y: timeline([[0, 0], [130, 0], [240, 0.5], [350, 0.5], [530, 0]]),
        },
        620
      );
    },
  },
  },

  ...{
  // 36. contact-round (portrait leans in and tilts warmly inside the held circular badge clip!)
  "contact-round": {
    rung: 1,
    motionClass: "drawing",
    means: "a contact badge: a person inside a circular portrait frame",
    says: "The ring holds still while the person greets: the head lifts slightly and tilts about the neck as the shoulders rise a little, pause, and settle back.",
    whyRung: "The portrait's own head and shoulders act (shoulder ends stay welded to the ring, head keeps >=1u clear of the ring), so no frame motion or added marks are needed.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const shoulders = kids.find((el) => el.tagName.toLowerCase() === "path");
      const circles = kids.filter((el) => el.tagName.toLowerCase() === "circle");
      if (!shoulders || circles.length < 2) return;
      const r = (el) => Number(el.getAttribute("r"));
      const head = r(circles[0]) < r(circles[1]) ? circles[0] : circles[1];
      const hx = Number(head.getAttribute("cx"));
      const hy = Number(head.getAttribute("cy"));
      const hr = r(head);
      const k = timeline([[0, 0], [180, 1, "out"], [340, 1], [600, 0, "inOut"]]);
      // Head pivots about its neck point (just below the chin).
      const headG = wrapPart(head, [hx, hy + hr + 0.5]);
      ctx.track(headG, { y: (ms) => -0.5 * k(ms), rotate: (ms) => 12 * k(ms) }, 680);
      // Shrug: the shoulder curve's middle rises while its ends stay on the ring.
      const L = shoulders.getTotalLength();
      const p0 = shoulders.getPointAtLength(0);
      const p1 = shoulders.getPointAtLength(L);
      const top = shoulders.getPointAtLength(L / 2);
      const restD = shoulders.getAttribute("d");
      const mx = (p0.x + p1.x) / 2;
      const half = (p1.x - p0.x) / 2;
      ctx.morph({
        duration: 680,
        onUpdate(_u, ms) {
          const v = k(ms);
          if (v <= 1e-3) {
            shoulders.setAttribute("d", restD);
            return;
          }
          const ty = top.y - 0.8 * v;
          const cy = lerp(p0.y, ty, 0.68);
          const d = `M${p0.x} ${p0.y}C${(mx - half * 0.74).toFixed(3)} ${cy.toFixed(3)} ${(mx - half * 0.41).toFixed(3)} ${ty.toFixed(3)} ${mx} ${ty.toFixed(3)}S${(mx + half * 0.74).toFixed(3)} ${cy.toFixed(3)} ${p1.x} ${p1.y}`;
          shoulders.setAttribute("d", d);
        },
      });
    },
  },
  },

  ...{
  // 37. content-quote (quote rule holds whole; two lines write left to right at matched pen speed)
  "content-quote": {
    rung: 3,
    motionClass: "drawing",
    means: "a pull quote: quoted lines write out beside the vertical rule",
    says: "The quote rule holds while both text lines draw back toward it, keep a short stub, and are written out again, top line first.",
    whyRung: "Writing lines beside the anchored rule is the act of quoting. Each line keeps its left third, so the quote never goes blank.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const lines = [...svg.querySelectorAll("path")].filter((el) => el.getBBox().height < 0.01);
      lines.forEach((line, i) => {
        const b = timeline([[0, 1], [150 + 30 * i, 0.3], [180 + 80 * i, 0.3], [460 + 90 * i, 1]]);
        const box = line.getBBox();
        const leftAtStart = startsNear(line, [box.x, box.y]);
        strokeSpan(line, ctx, (ms) => (leftAtStart ? [0, b(ms)] : [1 - b(ms), 1]), { duration: 680 });
      });
    },
  },
  },

  ...{
  // 43. easing-curve (flat ink bead launches from start anchor, rides exact cubic Bezier velocity, docks cleanly into end anchor)
  "easing-curve": {
    rung: 2,
    motionClass: "drawing",
    means: "an easing curve: motion follows the cubic Bezier velocity profile",
    says: "A flat ink point launches out of the start anchor, accelerates through the steep curve, and docks cleanly into the end anchor.",
    whyRung: "Riding the exact cubic Bezier from anchor to anchor with docking response and a calm Ma hold shows what an easing curve feels like without awkward midair fading (L-59, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const circles = [...svg.querySelectorAll("circle")];
      const startDot = circles[0];
      const endDot = circles[1];
      const traveler = addExtra(svg, "circle", {
        cx: "4",
        cy: "19.5",
        r: "2.2",
        fill: "currentColor",
        stroke: "none",
      });

      // Exact cubic Bezier control points from M4 19.5 C10.4 19.5 7.2 4.5 20 4.5
      const bez = (t, p0, p1, p2, p3) =>
        (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3;

      ctx.morph({
        duration: 840,
        onUpdate(u) {
          const travelEnd = 0.72;
          if (u <= travelEnd) {
            const p = u / travelEnd;
            const t = EASES.inOut(p);
            const x = bez(t, 4, 10.4, 7.2, 20);
            const y = bez(t, 19.5, 19.5, 4.5, 4.5);
            const tr = 2.2 + 0.45 * Math.sin(Math.PI * p);
            traveler.setAttribute("cx", x.toFixed(2));
            traveler.setAttribute("cy", y.toFixed(2));
            traveler.setAttribute("r", tr.toFixed(2));

            if (startDot) {
              const sr = p < 0.36 ? 2.2 - 0.65 * Math.sin((Math.PI * p) / 0.36) : 2.2;
              startDot.setAttribute("r", sr.toFixed(2));
            }
            if (endDot) {
              endDot.setAttribute("r", "2.2");
            }
          } else {
            // Docked cleanly onto end anchor (20, 4.5) with gentle reception pulse and calm Ma settle
            traveler.setAttribute("cx", "20");
            traveler.setAttribute("cy", "4.5");
            traveler.setAttribute("r", "2.2");
            if (startDot) startDot.setAttribute("r", "2.2");
            if (endDot) {
              const d = (u - travelEnd) / (1 - travelEnd);
              const er = d < 0.55 ? 2.2 + 0.65 * Math.sin((Math.PI * d) / 0.55) : 2.2;
              endDot.setAttribute("r", er.toFixed(2));
            }
          }
        },
      });
    },
  },
  },

  ...{
  // 50. file-text (page holds steady; both lines clear cleanly and write left to right led by a crisp flat nib bead)
  "file-text": {
    rung: 3,
    motionClass: "drawing",
    means: "a text document: lines of text write onto the page",
    says: "The page frame holds steady while the two text lines clear and write left to right at matched velocity led by a crisp flat nib.",
    whyRung: "Writing lines onto a steady page is a drawing act (L-12, L-52); clearing together and leading with a flat nib keeps writing legible at 20 px.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const lines = explodePath(paths[2]);
      if (lines.length < 2) return;
      const l0 = lines[0].getTotalLength();
      const l1 = lines[1].getTotalLength();
      const nib = addExtra(svg, "circle", { cx: "7.5", cy: "14", r: "0", fill: "currentColor", stroke: "none" });

      ctx.cleanups.push(() => {
        for (const el of lines) {
          el.style.strokeDasharray = "";
          el.style.strokeDashoffset = "";
          el.style.opacity = "";
        }
      });

      ctx.morph({
        duration: 820,
        onUpdate(_u, ms) {
          // Line 0 (len 9): retract 0..85, empty 85..125, write 125..405
          if (ms <= 0 || ms >= 810) {
            lines[0].style.strokeDasharray = "";
            lines[0].style.strokeDashoffset = "";
            lines[0].style.opacity = "1";
          } else if (ms < 85) {
            const k = EASES.out(ms / 85);
            lines[0].style.opacity = "1";
            lines[0].style.strokeDasharray = `${l0} ${l0 + 6}`;
            lines[0].style.strokeDashoffset = `${(-l0 * k).toFixed(2)}`;
          } else if (ms < 125) {
            lines[0].style.opacity = "0";
          } else if (ms < 405) {
            const p = EASES.soft((ms - 125) / 280);
            lines[0].style.opacity = "1";
            lines[0].style.strokeDasharray = `${l0} ${l0 + 6}`;
            lines[0].style.strokeDashoffset = `${(l0 * (1 - p)).toFixed(2)}`;
          } else {
            lines[0].style.strokeDasharray = "";
            lines[0].style.strokeDashoffset = "";
            lines[0].style.opacity = "1";
          }

          // Line 1 (len 6): retract 30..115, empty 115..425, write 425..635
          if (ms <= 30 || ms >= 810) {
            lines[1].style.strokeDasharray = "";
            lines[1].style.strokeDashoffset = "";
            lines[1].style.opacity = "1";
          } else if (ms < 115) {
            const k = EASES.out((ms - 30) / 85);
            lines[1].style.opacity = "1";
            lines[1].style.strokeDasharray = `${l1} ${l1 + 6}`;
            lines[1].style.strokeDashoffset = `${(-l1 * k).toFixed(2)}`;
          } else if (ms < 425) {
            lines[1].style.opacity = "0";
          } else if (ms < 635) {
            const p = EASES.soft((ms - 425) / 210);
            lines[1].style.opacity = "1";
            lines[1].style.strokeDasharray = `${l1} ${l1 + 6}`;
            lines[1].style.strokeDashoffset = `${(l1 * (1 - p)).toFixed(2)}`;
          } else {
            lines[1].style.strokeDasharray = "";
            lines[1].style.strokeDashoffset = "";
            lines[1].style.opacity = "1";
          }

          // Flat ink writing nib rides line 0 -> hops to line 1 -> holds calm Ma -> recedes
          if (ms >= 125 && ms < 405) {
            const p = EASES.soft((ms - 125) / 280);
            const pt = lines[0].getPointAtLength(p * l0);
            const rad = p < 0.14 ? lerp(0.9, 1.55, p / 0.14) : 1.55;
            nib.setAttribute("cx", pt.x.toFixed(2));
            nib.setAttribute("cy", pt.y.toFixed(2));
            nib.setAttribute("r", rad.toFixed(2));
          } else if (ms >= 405 && ms < 425) {
            nib.setAttribute("r", "0");
          } else if (ms >= 425 && ms < 635) {
            const p = EASES.soft((ms - 425) / 210);
            const pt = lines[1].getPointAtLength(p * l1);
            nib.setAttribute("cx", pt.x.toFixed(2));
            nib.setAttribute("cy", pt.y.toFixed(2));
            nib.setAttribute("r", "1.55");
          } else if (ms >= 635 && ms < 735) {
            const pt = lines[1].getPointAtLength(l1);
            nib.setAttribute("cx", pt.x.toFixed(2));
            nib.setAttribute("cy", pt.y.toFixed(2));
            nib.setAttribute("r", "1.55");
          } else if (ms >= 735 && ms < 810) {
            const k = EASES.out((ms - 735) / 75);
            const pt = lines[1].getPointAtLength(l1);
            nib.setAttribute("cx", pt.x.toFixed(2));
            nib.setAttribute("cy", pt.y.toFixed(2));
            nib.setAttribute("r", lerp(1.55, 0, k).toFixed(2));
          } else {
            nib.setAttribute("r", "0");
          }
        },
      });
    },
  },
  },

  ...{
  // 51. file-x-2 (document holds whole; corner X strokes cross sequentially without rotating)
  "file-x-2": {
    rung: 3,
    motionClass: "drawing",
    means: "a rejected file: an X crossed in the bottom corner",
    says: "The corner X pulls in to a small centred X, then strikes back out stroke by stroke, and the page is pushed away from it and slides back.",
    whyRung: "A rejection acts on the file: the X strikes and the page recoils from that corner as one rigid sheet. The X always keeps its 4u centre, so it never reads as a pen or a slash.",
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const kids = [...shapeContainer(svg).children];
      if (kids.length < 4) return;
      crossFromCentre(kids[2], kids[3], ctx, { keepU: 4, duration: 620 });
      const page = wrapPart([kids[0], kids[1]], [12, 12]);
      const shove = timeline([[0, 0], [120, 0], [260, 1], [330, 1], [540, 0]]);
      ctx.track(page, { x: (ms) => -0.6 * shove(ms), y: (ms) => -0.4 * shove(ms) }, 620);
    },
  },
  },

  ...{
  // 58. git-branch (trunk holds whole; branch curve grows true upward from trunk (6,15) to head (15,6) + commit dot pulse)
  "git-branch": {
    rung: 2,
    motionClass: "drawing",
    means: "a git branch: a new branch splits upward from the main trunk",
    says: "The trunk and both nodes hold whole while the branch pulls back toward the trunk, grows out again to the head commit, and the head node fills solid for a beat.",
    whyRung: "Branching is drawn from the glyph's own branch stroke in root-to-head order (a stub always stays at the root, no blank); the head node's own counter fills solid as the commit lands, then empties.",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const paths = kids.filter((el) => el.tagName.toLowerCase() === "path");
      const nodes = kids.filter((el) => el.tagName.toLowerCase() === "circle");
      if (paths.length < 2 || nodes.length < 2) return;
      const [branch, trunk] = paths;
      const centre = (n) => [Number(n.getAttribute("cx")), Number(n.getAttribute("cy"))];
      // Root node = the one the trunk runs into; head node = the other one.
      const tL = trunk.getTotalLength();
      const tEnds = [trunk.getPointAtLength(0), trunk.getPointAtLength(tL)];
      const nearTrunk = (n) => Math.min(...tEnds.map((p) => Math.hypot(p.x - centre(n)[0], p.y - centre(n)[1])));
      const head = nearTrunk(nodes[0]) > nearTrunk(nodes[1]) ? nodes[0] : nodes[1];
      const headAtStart = startsNear(branch, centre(head));
      // Head end retracts toward the root (78%), pauses, and regrows to the head.
      const cut = timeline([[0, 0], [110, 0.78, "out"], [150, 0.78], [380, 0, "out"]]);
      strokeSpan(branch, ctx, (ms) => (headAtStart ? [cut(ms), 1] : [0, 1 - cut(ms)]), { duration: 700 });
      fillNode(c, head, ctx, { at: 340, duration: 700 });
    },
  },
  },

  ...{
  // 59. git-fork (stem grows bottom-to-top, splits symmetrically into left & right arms + twin commit dot pulse)
  "git-fork": {
    rung: 2,
    motionClass: "drawing",
    means: "a repository fork: one trunk splits symmetrically upward into two branches",
    says: "All three nodes hold whole while the stem rises from the root, splits symmetrically into both arms, and lights both fork heads.",
    whyRung: "Rebuilds the reversed SVG path into true bottom-to-top stem and mirrored fork arms (L-09, L-36), finishing with synchronized flat commit pulses (L-47, L-59, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const origPath = svg.querySelector("path");
      if (!origPath) return;
      origPath.style.opacity = "0";

      // True bottom-to-top geometry, pixel-identical to M6 7v2c0 3 2 3 6 3s6 0 6-3V7M12 12v5
      // or, for the 16 px master, to M5 8v1c0 3 1 4 4 4h6c3 0 4-1 4-4V8M12 13v3
      const small = (origPath.getAttribute("d") || "").startsWith("M5 ");
      const stem = addExtra(svg, "path", { d: small ? "M12 16V13" : "M12 17V12", fill: "none", stroke: "currentColor" });
      const leftArm = addExtra(svg, "path", {
        d: small ? "M12 13H9C6 13 5 12 5 9V8" : "M12 12C8 12 6 12 6 9V7",
        fill: "none",
        stroke: "currentColor",
      });
      const rightArm = addExtra(svg, "path", {
        d: small ? "M12 13H15C18 13 19 12 19 9V8" : "M12 12C16 12 18 12 18 9V7",
        fill: "none",
        stroke: "currentColor",
      });

      ctx.draw(stem, { duration: 280, delay: 0, mode: "retract-draw", ease: "draw" });
      ctx.draw(leftArm, { duration: 380, delay: 140, mode: "retract-draw", ease: "draw" });
      ctx.draw(rightArm, { duration: 380, delay: 140, mode: "retract-draw", ease: "draw" });
      pulseNodeDot(svg, small ? 5 : 6, 5, 1.15, ctx, { at: 430, out: 100, hold: 150, back: 150, duration: 840 });
      pulseNodeDot(svg, small ? 19 : 18, 5, 1.15, ctx, { at: 430, out: 100, hold: 150, back: 150, duration: 840 });
    },
  },
  },

  ...{
  // 60. git-pull-request (trunk holds; PR route travels upward & left from feature node toward target node + merge dot pulse)
  "git-pull-request": {
    rung: 2,
    motionClass: "drawing",
    means: "a pull request: an incoming branch routes upward and left into the target branch",
    says: "The nodes and main branch hold steady while the request route pulls back toward the feature node, then runs up and round the corner with its arrowhead riding the tip, and the target node fills solid for a beat.",
    whyRung: "The glyph's own route and arrowhead act out the request travelling from the feature commit into the target (the head turns the corner with the stroke, never blanks); the target node's counter fills solid as it arrives.",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const nodes = kids.filter((el) => el.tagName.toLowerCase() === "circle");
      const prEl = kids.filter((el) => el.tagName.toLowerCase() === "path").find((p) => splitPathCount(p) > 1);
      if (!prEl || nodes.length < 2) return;
      const subs = explodePath(prEl);
      const lens = subs.map((s) => s.getTotalLength());
      const route = subs[lens.indexOf(Math.max(...lens))];
      const arrow = subs.find((s) => s !== route);
      const L = route.getTotalLength();
      const at = (s) => route.getPointAtLength(Math.max(0, Math.min(L, s)));
      const tip = at(L);
      const angleAt = (s) => {
        // Trailing chord: 3u at rest (the straight end), up to 4.5u in the bend, so the wings ride clear of the curve.
        const a = at(s - Math.min(4.5, 3 + 0.9 * (L - s)));
        const b = at(s);
        return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      };
      const restAngle = angleAt(L);
      // Target = node nearest the route tip.
      const centre = (n) => [Number(n.getAttribute("cx")), Number(n.getAttribute("cy"))];
      const dist = (n) => Math.hypot(centre(n)[0] - tip.x, centre(n)[1] - tip.y);
      const target = dist(nodes[0]) < dist(nodes[1]) ? nodes[0] : nodes[1];

      const reach = timeline([[0, 1], [130, 0.5, "out"], [170, 0.5], [400, 1, "inOut"]]);
      strokeSpan(route, ctx, (ms) => [0, reach(ms)], { duration: 700 });
      const head = arrow ? wrapPart(arrow, [tip.x, tip.y]) : null;
      if (head) {
        ctx.morph({
          duration: 700,
          onUpdate(_u, ms) {
            const b = reach(ms);
            if (b >= 1 - 1e-4) {
              head.style.transform = "";
              return;
            }
            const p = at(b * L);
            let rot = angleAt(b * L) - restAngle;
            rot = ((rot + 540) % 360) - 180;
            head.style.transform = `translate(${(p.x - tip.x).toFixed(3)}px, ${(p.y - tip.y).toFixed(3)}px) rotate(${rot.toFixed(2)}deg)`;
          },
        });
      }
      fillNode(c, target, ctx, { at: 370, duration: 700 });
    },
  },
  },

  ...{
  // 76. list-checks (each check ticks calligraphically, triggering its paired task line to nudge cleanly into place)
  "list-checks": {
    rung: 3,
    motionClass: "drawing",
    means: "a checklist: tasks get ticked off in order",
    says: "The first checkmark ticks and its row confirms, followed by the second checkmark and row settling calmly.",
    whyRung: "Couples calligraphic sequential checkmarks with subtle per-row confirmation nudges so the story reads strongly beside neighboring icons (L-52, L-57, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const [check1, line1, check2, line2] = explodePath(svg.querySelector("path"));
      tickCheckStroke(check1, ctx, { duration: 400, delay: 0, cornerRatio: 0.315 });
      tickCheckStroke(check2, ctx, { duration: 400, delay: 200, cornerRatio: 0.315 });

      if (line1) {
        line1.style.transformBox = "view-box";
        line1.style.transformOrigin = "10px 7px";
        ctx.track(
          line1,
          { x: lunge(1.2, { at: 210, anticipate: 0, out: 120, hold: 100, spring: SPRINGS.firm }) },
          820
        );
      }
      if (line2) {
        line2.style.transformBox = "view-box";
        line2.style.transformOrigin = "10px 16px";
        ctx.track(
          line2,
          { x: lunge(1.2, { at: 410, anticipate: 0, out: 120, hold: 100, spring: SPRINGS.firm }) },
          820
        );
      }
    },
  },
  },

  ...{
  // 87. minus (single clean subtraction stroke left to right)
  minus: {
    rung: 3,
    motionClass: "drawing",
    means: "a minus dash: a clean subtraction stroke",
    says: "The left end holds while the right half of the dash is taken away, pauses, and is drawn back out to its full length.",
    whyRung: "A single bar has no sub-parts; subtracting half of its own stroke (left end pinned, y and weight constant) tells the minus without scaling or a blank frame.",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const bar = shapeContainer(svg).querySelector("path");
      if (!bar) return;
      // Keep the left end: whichever end of the stroke has the smaller x.
      const box = bar.getBBox();
      const leftAtStart = startsNear(bar, [box.x, box.y + box.height / 2]);
      const b = timeline([[0, 1], [155, 0.5, "out"], [235, 0.5], [480, 1, "inOut"]]);
      strokeSpan(bar, ctx, (ms) => (leftAtStart ? [0, b(ms)] : [1 - b(ms), 1]), { duration: 600 });
    },
  },
  },

  ...{
  // 88. minus-circle (outer ring holds whole; inner minus dash sweeps left to right)
  "minus-circle": {
    rung: 3,
    motionClass: "drawing",
    means: "a remove circle: a minus stroke drawn inside a ring",
    says: "The minus presses down as half of it is taken away, the ring gives way 35 ms later, and both come up as the stroke draws out again.",
    whyRung: "Removing is taking away: half of the minus goes and returns, left end pinned, as in minus. The ring takes the press as one rigid part, so the act reads at 16 px.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const ringEl = c.querySelector("circle");
      const barEl = c.querySelector("path");
      if (!ringEl || !barEl) return;
      const box = barEl.getBBox();
      const leftAtStart = startsNear(barEl, [box.x, box.y]);
      const b = timeline([[0, 1], [150, 0.5], [200, 0.5], [430, 1]]);
      strokeSpan(barEl, ctx, (ms) => (leftAtStart ? [0, b(ms)] : [1 - b(ms), 1]), { duration: 640 });
      const ring = wrapPart(ringEl, [12, 12]);
      const bar = wrapPart(barEl, [12, 12]);
      ctx.track(bar, { y: timeline([[0, 0], [140, 1], [200, 1], [400, 0]]) }, 640);
      ctx.track(ring, { y: timeline([[0, 0], [35, 0], [175, 0.5], [220, 0.5], [470, 0]]) }, 640);
    },
  },
  },

  ...{
  // 100. paperclip (continuous bent-wire loop trace keeping >=78% ink visible — L-20)
  paperclip: closedLoopTrace({
    getPath: (svg) => shapeContainer(svg).querySelector("path"),
    means: "a paperclip: one continuous bent wire spiral",
    says: "A smooth circuit traces the continuous bent wire from inner loop to outer bend while keeping the clip silhouette intact.",
    whyRung: "A paperclip is one bent wire with no separate part to move. A short gap runs along the wire to show its path, and most of the clip stays visible.",
    duration: 860,
  }),
  },

  ...{
  // 111. presentation (board & tripod hold whole; trend line plots left-to-right led by a flat plotting dot that breathes at the summit)
  presentation: {
    rung: 2,
    motionClass: "drawing",
    means: "a presentation chart: a rising trend plots across the screen",
    says: "The board and stand hold whole while the trend line plots left to right with a live plotting point pausing at the peak.",
    whyRung: "Synchronizes the exact path draw and leading flat ink point in one tween so the trend plots crisply and holds its summit beat (L-12, L-59, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const [, , chart] = explodePath(svg.querySelector("path"));
      if (!chart || typeof chart.getTotalLength !== "function") return;
      const L = chart.getTotalLength();
      if (!L || !Number.isFinite(L)) return;

      chart.style.strokeDasharray = `${L} ${L + 6}`;
      const penDot = addExtra(svg, "circle", {
        cx: "7",
        cy: "12",
        r: "0",
        fill: "currentColor",
        stroke: "none",
      });

      ctx.morph({
        duration: 820,
        onUpdate(u) {
          const retractEnd = 0.11;
          const drawStart = 0.13;
          const drawEnd = 0.68;
          const holdEnd = 0.86;

          if (u <= retractEnd) {
            chart.style.strokeDashoffset = `${(-L * EASES.out(u / retractEnd)).toFixed(2)}`;
            penDot.setAttribute("r", "0");
          } else if (u < drawStart) {
            chart.style.strokeDashoffset = `${L.toFixed(2)}`;
            penDot.setAttribute("r", "0");
          } else if (u <= drawEnd) {
            const p = EASES.soft((u - drawStart) / (drawEnd - drawStart));
            chart.style.strokeDashoffset = `${(L * (1 - p)).toFixed(2)}`;
            const pt = chart.getPointAtLength(p * L);
            const r = p < 0.14 ? 1.45 * (p / 0.14) : 1.45;
            penDot.setAttribute("cx", pt.x.toFixed(2));
            penDot.setAttribute("cy", pt.y.toFixed(2));
            penDot.setAttribute("r", r.toFixed(2));
          } else if (u <= holdEnd) {
            chart.style.strokeDashoffset = "0";
            const pt = chart.getPointAtLength(L);
            penDot.setAttribute("cx", pt.x.toFixed(2));
            penDot.setAttribute("cy", pt.y.toFixed(2));
            penDot.setAttribute("r", "1.45");
          } else {
            chart.style.strokeDashoffset = "0";
            const k = (u - holdEnd) / (1 - holdEnd);
            const pt = chart.getPointAtLength(L);
            penDot.setAttribute("cx", pt.x.toFixed(2));
            penDot.setAttribute("cy", pt.y.toFixed(2));
            penDot.setAttribute("r", (1.45 * (1 - EASES.out(k))).toFixed(2));
          }
        },
      });
    },
  },
  },

  ...{
  // 112. project-command (⌘ 4-loop continuous 360° circuit keeping >=78% ink visible — L-20)
  "project-command": closedLoopTrace({
    getPath: (svg) => svg.querySelector("path"),
    means: "a command knot: a continuous four-loop circuit",
    says: "A continuous trace flows smoothly through all four loops while keeping the knot silhouette whole.",
    whyRung: "The command sign is one unbroken line with four loops. Nothing can move on its own, so a short gap follows the line through every loop.",
    duration: 720,
  }),
  },

  ...{
  // 133. square (clean 360° perimeter circuit keeping >=78% ink visible — L-20)
  square: closedLoopTrace({
    getPath: (svg) => svg.querySelector("rect"),
    means: "a rounded square: a clean closed frame",
    says: "A continuous trace glides around all four rounded sides while keeping the square frame intact.",
    whyRung: "A plain square has no inner part to act, and turning it would suggest rotation. A short gap travels around the edge while the frame stays in place.",
    duration: 780,
  }),
  },

  ...{
  // 138. table-2 (frame holds; header rule then column rule draw, and flat monochrome header band briefly tints & breathes)
  "table-2": {
    rung: 3,
    motionClass: "drawing",
    means: "a data table: header and column dividers structure the grid",
    says: "The frame and the header corner cell hold while the header rule redraws rightward from the column junction, then the column rule redraws downward from it.",
    whyRung: "Ruling a table is a drawing act; both rules keep their 6u stubs to the (9,9) junction, so the grid always reads, and they redraw in ruling order (rightward, then downward).",
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const path = c.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      const horiz = parts.find((p) => p.getBBox().height < 0.01);
      const vert = parts.find((p) => p.getBBox().width < 0.01);
      if (!horiz || !vert) return;
      const hb = horiz.getBBox();
      const vb = vert.getBBox();
      // Junction = where the rules cross; each keeps its stub from the frame to that junction.
      const rule = (el, keep, redrawAt) => {
        const fromStart = startsNear(el, el === horiz ? [hb.x, hb.y] : [vb.x, vb.y]);
        const b = timeline([[0, 1], [100, keep, "out"], [redrawAt, keep], [redrawAt + 220, 1, "inOut"]]);
        strokeSpan(el, ctx, (ms) => (fromStart ? [0, b(ms)] : [1 - b(ms), 1]), { duration: 620 });
      };
      rule(horiz, (vb.x - hb.x) / hb.width, 110);
      rule(vert, (hb.y - vb.y) / vb.height, 235);
    },
  },
  },

  ...{
  // 146. ui-text-scale (frame holds; headline & caption bars smoothly expand in measure and leading via pure vector morph!)
  "ui-text-scale": {
    rung: 1,
    motionClass: "drawing",
    means: "UI text scale: typography steps up in size and spacing inside a frame",
    says: "The outer card holds steady while the headline and caption lines smoothly expand in length and leading, breathe at the larger scale, and return.",
    whyRung: "Acts out typography scaling directly through pure vector line endpoints and vertical leading with zero stroke scaling (L-33, L-55, L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const headline = paths[0];
      const caption = paths[1];
      if (!headline || !caption) return;

      const curve = breathe(1, { at: 0, out: 220, hold: 220, back: 280 });
      ctx.morph({
        duration: 780,
        onUpdate(_u, ms) {
          const k = curve(ms);
          const hy = lerp(10.5, 9.2, k);
          const hx2 = lerp(17.0, 18.2, k);
          const cy = lerp(14.5, 15.6, k);
          const cx2 = lerp(12.5, 15.6, k);
          headline.setAttribute("d", `M7 ${hy.toFixed(2)}H${hx2.toFixed(2)}`);
          caption.setAttribute("d", `M7 ${cy.toFixed(2)}H${cx2.toFixed(2)}`);
        },
      });
    },
  },
  },

  ...{
  // 154. x (two diagonals cross sequentially without rotating)
  x: {
    rung: 3,
    motionClass: "drawing",
    means: "a close cross: two strokes cross cleanly",
    says: "Both strokes pull in to a small centred X, then strike back out to their ends, the second just after the first, without rotating.",
    whyRung: "Crossing an X is a two-stroke drawing act; growing each diagonal outward from a retained 11u centre (half size) keeps an X in every frame (no blank, no lone slash).",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const [s1, s2] = explodePath(shapeContainer(svg).querySelector("path"));
      crossFromCentre(s1, s2, ctx, { keepU: 11, duration: 600 });
    },
  },
  },

  ...{
  // ---- Release 2 additions (155–175) ----

  // 166. source-dashboard (bar chart sibling, direct local helper — no circular import)
  "source-dashboard": {
    rung: 1,
    motionClass: "drawing",
    means: "a dashboard source: its tiles re-lay out",
    says: "The rounded panel holds while the tile dividers slide: the column divider moves right with its cross rule, the cross rule drops, they pause, and glide back to the original layout.",
    whyRung: "The panel's own dividers are the dashboard's layout, so resizing the tiles by moving those strokes (constant weight, frame fixed) is the act itself; no added marks are needed.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const path = c.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      const vert = parts.find((p) => p.getBBox().width < 0.01);
      const horiz = parts.find((p) => p.getBBox().height < 0.01);
      if (!vert || !horiz) return;
      const vb = vert.getBBox();
      const hb = horiz.getBBox();
      const restV = vert.getAttribute("d");
      const restH = horiz.getAttribute("d");
      const right = hb.x + hb.width; // the cross rule stays welded to the panel's right wall
      const dx = timeline([[0, 0], [180, 2, "out"], [370, 2], [620, 0, "inOut"]]);
      const dy = timeline([[0, 0], [70, 0], [250, 1.5, "out"], [370, 1.5], [620, 0, "inOut"]]);
      ctx.morph({
        duration: 680,
        onUpdate(_u, ms) {
          const x = dx(ms);
          const y = dy(ms);
          if (Math.abs(x) < 1e-3 && Math.abs(y) < 1e-3) {
            vert.setAttribute("d", restV);
            horiz.setAttribute("d", restH);
            return;
          }
          vert.setAttribute("d", `M${(vb.x + x).toFixed(3)} ${vb.y}V${vb.y + vb.height}`);
          horiz.setAttribute("d", `M${(vb.x + x).toFixed(3)} ${(hb.y + y).toFixed(3)}H${right}`);
        },
      });
    },
  },
  },

  ...{
  // 170. source-visualization (bar chart sibling, direct local helper — no circular import)
  "source-visualization": {
    rung: 1,
    motionClass: "drawing",
    means: "a visualization source: its values update",
    says: "The baseline holds steady while each bar dips toward it and climbs back to its value, left to right, settling calmly.",
    whyRung: "Matches bar-chart-3 and source-dashboard siblings with identical bar geometry (L-19, L-36, L-47).",
    holds: false,
    duration: 840,
    animate: animateBarChart3,
  },
  },

  ...{
  // 174. task-inline-check (12x12 checkmark ticked cleanly left-to-right with calligraphic cadence)
  "task-inline-check": {
    rung: 3,
    motionClass: "drawing",
    means: "an inline task check: a crisp confirmation tick",
    says: "The inline checkmark's long stroke draws back toward the corner while the downstroke and part of the rise stay, pauses, and strikes up again to the tip.",
    whyRung: "Matches check sibling class; on the native 12-unit grid the tick keeps 78% of the path (the rise stays clearly taller than the downstroke) so it reads as a tick, not a chevron, in every frame.",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      tickCheckStroke(svg.querySelector("path"), ctx, { duration: 580, cornerRatio: 0.78 });
    },
  },
  },

  ...{
  // 175. task-selection-check (24x24 checkmark normalized left-to-right with calligraphic cadence)
  "task-selection-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a selection checkmark: a crisp left-to-right confirmation tick",
    says: "The checkmark's long stroke draws back toward the corner while the short downstroke and part of the rise stay, pauses, and strikes up again to the tip.",
    whyRung: "Matches check and task-inline-check; the stroke is redrawn in writing order (left to right) and keeps 78% of its length (rise taller than the downstroke), so it is a tick, never a chevron, in every frame.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const p = svg.querySelector("path");
      if (!p) return;
      // Original path draws right-to-left (m20 6-11 11-5-5); draw left-to-right on stage, rest restores exact original SVG
      const rest = p.getAttribute("d");
      p.setAttribute("d", "M4 12l5 5L20 6");
      ctx.cleanups.push(() => p.setAttribute("d", rest));
      tickCheckStroke(p, ctx, { duration: 620, cornerRatio: 0.78 });
      // Frame 0 and the settled tail show the original path itself (same length, so the dash still fits).
      ctx.morph({
        duration: 640,
        onUpdate(_u, ms) {
          p.setAttribute("d", ms <= 0 || ms >= 600 ? rest : "M4 12l5 5L20 6");
        },
      });
    },
  },
  },
};
