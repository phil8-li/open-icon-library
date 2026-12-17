/**
 * Open Icon Library stories — category: drawing (27 icons).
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
} from "../story-builders.mjs";

/**
 * Calligraphic two-beat checkmark tick (L-46, L-61):
 * Retracts cleanly in ~75ms, strikes swiftly down to the corner vertex, pauses 28ms to pivot the nib,
 * sweeps confidently up the long arm, and breathes briefly at exact rest.
 */
function tickCheckStroke(pathEl, ctx, { duration = 640, delay = 0, cornerRatio = 0.315 } = {}) {
  if (!pathEl || typeof pathEl.getTotalLength !== "function") return null;
  const L = pathEl.getTotalLength();
  if (!L || !Number.isFinite(L)) return null;

  const gap = Math.max(6, L * 0.25);
  const period = 2 * L + gap;
  pathEl.style.strokeDasharray = `${L.toFixed(2)} ${(L + gap).toFixed(2)}`;
  ctx.cleanups.push(() => {
    pathEl.style.strokeDasharray = "";
    pathEl.style.strokeDashoffset = "";
  });

  const retractEnd = Math.min(0.16, 75 / duration);
  const drawStart = retractEnd + 0.02;
  const downEnd = drawStart + 0.19;
  const pivotEnd = downEnd + 0.045;
  const upEnd = 0.84;
  // Unwrapped monotonic offsets: 0 -> -L -> -(L+gap) -> -(L+gap+L*cornerRatio) -> -(2L+gap)
  const drawOrigin = -(L + gap);
  const cornerOff = drawOrigin - L * cornerRatio;
  const steps = Math.max(28, Math.round(duration / 12));
  const offsets = new Set([0, retractEnd, drawStart, downEnd, pivotEnd, upEnd, 1]);
  for (let i = 1; i < steps; i++) offsets.add(i / steps);
  const sorted = [...offsets].sort((a, b) => a - b);

  const frames = sorted.map((u) => {
    let off;
    if (u <= retractEnd) {
      off = -L * EASES.out(u / retractEnd);
    } else if (u < drawStart) {
      const k = (u - retractEnd) / (drawStart - retractEnd);
      off = -L - gap * k;
    } else if (u <= downEnd) {
      const k = (u - drawStart) / (downEnd - drawStart);
      off = lerp(drawOrigin, cornerOff, EASES.inOut(k));
    } else if (u <= pivotEnd) {
      off = cornerOff;
    } else if (u <= upEnd) {
      const k = (u - pivotEnd) / (upEnd - pivotEnd);
      off = lerp(cornerOff, -period, EASES.out(k));
    } else {
      off = -period;
    }
    return { offset: u, strokeDashoffset: `${off.toFixed(2)}` };
  });
  return ctx.waapi(pathEl, frames, { duration, delay, easing: "linear", fill: "both" });
}

/**
 * Decisive sequential X cross without rotation (L-33, L-46, L-61):
 * First diagonal slashes down-right, then second diagonal crosses down-left while first is visible,
 * finishing with a calm Ma beat at exact rest.
 */
function drawCrossX(s1, s2, ctx, duration = 680) {
  if (!s1 || !s2) return;
  ctx.draw(s1, { duration: 380, delay: 0, mode: "retract-draw", ease: "draw" });
  ctx.draw(s2, { duration: 380, delay: 155, mode: "retract-draw", ease: "draw" });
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

  const bars = [
    { d: "M3 21V12c0-.7.3-1 1-1h5v10", fromY: 11.2, at: 0, within: 420 },
    { d: "M9 21V4c0-.7.3-1 1-1h4c.7 0 1 .3 1 1v17", fromY: 19.2, at: 110, within: 460 },
    { d: "M15 21V7h5c.7 0 1 .3 1 1v13", fromY: 15.2, at: 220, within: 460 },
  ];

  for (const b of bars) {
    const g = addExtra(stage, "g");
    g.style.transformBox = "view-box";
    g.style.transformOrigin = "12px 21px";
    addExtra(g, "path", { d: b.d, fill: "none", stroke: "currentColor" });
    ctx.track(
      g,
      { y: settle(0, { from: b.fromY, at: b.at, spring: SPRINGS.firm, within: b.within }) },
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
  // 7. at-sign
  "at-sign": {
    rung: 3,
    motionClass: "drawing",
    means: "an at-sign: a continuous address loop wrapping the core",
    says: "The inner rounded core holds rock steady while the outer tail sweeps a full continuous circuit around it.",
    whyRung: "A typographic loop with no mechanical joints traces one unbroken 360-degree circuit keeping >=78% ink visible (L-20).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const outerLoop = c.querySelector("path");
      ctx.draw(outerLoop, { duration: 820, mode: "loop" });
    },
  },

  // 8. bar-chart-3 (baseline held, 3 bars rise sequentially bottom-to-top, L-19/L-24/L-36/L-61)
  "bar-chart-3": {
    rung: 1,
    motionClass: "drawing",
    means: "a bar chart: columns rise sequentially from the baseline",
    says: "The baseline holds steady while the three bars rise one by one from bottom to top and settle calmly.",
    whyRung: "Each bar rises whole from behind a static clip along the baseline at constant stroke weight (L-19, L-33, L-36).",
    holds: false,
    duration: 840,
    animate: animateBarChart3,
  },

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

  // 19. check (calligraphic two-beat tick: downstroke -> nib pivot -> confident upstroke -> Ma)
  check: {
    rung: 3,
    motionClass: "drawing",
    means: "a checkmark: a hand-drawn confirmation tick",
    says: "The checkmark strikes cleanly down to the corner, pivots, sweeps up to the tip, and rests calmly.",
    whyRung: "Ticking a check is a drawing action; the two-beat nib cadence gives crisp calligraphic weight without scaling or bouncing (L-33, L-61).",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      tickCheckStroke(svg.querySelector("path"), ctx, { duration: 620, cornerRatio: 0.32 });
    },
  },

  // 29. circle-x (outer ring holds; two X diagonals cross sequentially without rotating)
  "circle-x": {
    rung: 3,
    motionClass: "drawing",
    means: "a cancel circle: an X crossed inside a ring",
    says: "The outer ring holds whole while the two X strokes cross sequentially without rotating.",
    whyRung: "Crossing an X is a decisive two-stroke drawing act played at a calm, readable pace (L-56, L-61).",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const [s1, s2] = explodePath(svg.querySelector("path"));
      drawCrossX(s1, s2, ctx, 680);
    },
  },

  // 36. contact-round (portrait leans in and tilts warmly inside the held circular badge clip!)
  "contact-round": {
    rung: 1,
    motionClass: "drawing",
    means: "a contact badge: a person inside a circular portrait frame",
    says: "The circular badge holds steady while the portrait leans slightly forward with a warm, calm head tilt inside the frame.",
    whyRung: "Exploits the badge's true circular occlusion geometry (shoulders on r=6 centered at (12,21) clipped cleanly inside the r=10 ring) so the contact greets warmly without detaching from the rim (L-59, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const origShoulders = svg.querySelector("path");
      const circles = [...svg.querySelectorAll("circle")];
      const origHead = circles[0];
      const outerRing = circles[1];
      if (!origShoulders || !origHead || !outerRing) return;

      origShoulders.style.opacity = "0";
      origHead.style.opacity = "0";

      // Clip interior cleanly at r=10 centerline so extended shoulders stay seamlessly bound inside the outer ring
      const clipId = addClipPath(svg, "M22 12A10 10 0 1 0 2 12A10 10 0 1 0 22 12Z");
      const stage = addExtra(svg, "g", { "clip-path": `url(#${clipId})` });
      svg.insertBefore(stage, outerRing);

      // Shoulders circle (cx=12, cy=21, r=6) matches M17.925 20.056a6 6 0 0 0-11.851.001 to 3 decimals
      const shouldersG = addExtra(stage, "g");
      shouldersG.style.transformBox = "view-box";
      shouldersG.style.transformOrigin = "12px 21px";
      addExtra(shouldersG, "circle", { cx: "12", cy: "21", r: "6", fill: "none", stroke: "currentColor" });

      // Head pivots around neck tangent point (12, 15) and lifts slightly ahead of shoulders so they never overlap
      const headG = addExtra(stage, "g");
      headG.style.transformBox = "view-box";
      headG.style.transformOrigin = "12px 15px";
      addExtra(headG, "circle", { cx: "12", cy: "11", r: "4", fill: "none", stroke: "currentColor" });

      ctx.track(
        shouldersG,
        { y: breathe(-1.0, { at: 0, out: 200, hold: 190, back: 300 }) },
        820
      );
      ctx.track(
        headG,
        {
          y: breathe(-1.1, { at: 0, out: 200, hold: 190, back: 300 }),
          rotate: breathe(13, { at: 15, out: 210, hold: 190, back: 295 }),
        },
        820
      );
    },
  },

  // 37. content-quote (quote rule holds whole; two lines write left to right at matched pen speed)
  "content-quote": {
    rung: 3,
    motionClass: "drawing",
    means: "a pull quote: quoted lines write out beside the vertical rule",
    says: "The vertical quote rule holds steady while the two text lines write left to right at matched pace and settle calmly.",
    whyRung: "Writing lines beside the anchored rule is the act of quoting; matched pen velocity keeps both lines balanced (L-12, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      // paths[1] length 12 (370ms), paths[2] length 8 (270ms, delayed 195ms so paths[1] is >50% drawn)
      ctx.draw(paths[1], { duration: 380, delay: 0, mode: "retract-draw", ease: "draw" });
      ctx.draw(paths[2], { duration: 300, delay: 195, mode: "retract-draw", ease: "draw" });
    },
  },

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

  // 51. file-x-2 (document holds whole; corner X strokes cross sequentially without rotating)
  "file-x-2": {
    rung: 3,
    motionClass: "drawing",
    means: "a rejected file: an X crossed in the bottom corner",
    says: "The document page holds whole while the two corner X strokes cross sequentially without rotating.",
    whyRung: "Matches circle-x and x sibling class (L-47, L-56).",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      drawCrossX(c.children[2], c.children[3], ctx, 680);
    },
  },

  // 58. git-branch (trunk holds whole; branch curve grows true upward from trunk (6,15) to head (15,6) + commit dot pulse)
  "git-branch": {
    rung: 2,
    motionClass: "drawing",
    means: "a git branch: a new branch splits upward from the main trunk",
    says: "The main trunk and nodes hold whole while the branch curve draws upward from the trunk and lights the head commit.",
    whyRung: "Splits the compound path so the trunk holds solid and the branch curves in true root-to-head direction (L-09, L-36), ending with a flat commit pulse and Ma hold (L-59, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const origPath = c.children[0];
      if (!origPath) return;
      origPath.style.opacity = "0";

      // Held vertical main trunk (6,15) -> (6,3)
      addExtra(c, "path", { d: "M6 15V3", fill: "none", stroke: "currentColor" });
      // Reversed outward branch curve: (6,15) -> (15,6), pixel-identical to M15 6a9 9 0 0 0-9 9
      const branchCurve = addExtra(c, "path", {
        d: "M6 15A9 9 0 0 1 15 6",
        fill: "none",
        stroke: "currentColor",
      });

      ctx.draw(branchCurve, { duration: 480, delay: 0, mode: "retract-draw", ease: "draw" });
      pulseNodeDot(c, 18, 6, 1.35, ctx, { at: 380, out: 110, hold: 170, back: 170, duration: 840 });
    },
  },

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
      const stem = addExtra(svg, "path", { d: "M12 17V12", fill: "none", stroke: "currentColor" });
      const leftArm = addExtra(svg, "path", {
        d: "M12 12C8 12 6 12 6 9V7",
        fill: "none",
        stroke: "currentColor",
      });
      const rightArm = addExtra(svg, "path", {
        d: "M12 12C16 12 18 12 18 9V7",
        fill: "none",
        stroke: "currentColor",
      });

      ctx.draw(stem, { duration: 280, delay: 0, mode: "retract-draw", ease: "draw" });
      ctx.draw(leftArm, { duration: 380, delay: 140, mode: "retract-draw", ease: "draw" });
      ctx.draw(rightArm, { duration: 380, delay: 140, mode: "retract-draw", ease: "draw" });
      pulseNodeDot(svg, 6, 5, 1.15, ctx, { at: 430, out: 100, hold: 150, back: 150, duration: 840 });
      pulseNodeDot(svg, 18, 5, 1.15, ctx, { at: 430, out: 100, hold: 150, back: 150, duration: 840 });
    },
  },

  // 60. git-pull-request (trunk holds; PR route travels upward & left from feature node toward target node + merge dot pulse)
  "git-pull-request": {
    rung: 2,
    motionClass: "drawing",
    means: "a pull request: an incoming branch routes upward and left into the target branch",
    says: "The main branch holds steady while the pull request path routes upward from the feature node toward the target and lights it.",
    whyRung: "Reverses the PR stroke to travel from the feature commit toward the target node (L-09, L-36), matching git-branch and git-fork siblings (L-47, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const origPr = c.children[2];
      if (!origPr) return;
      origPr.style.opacity = "0";

      // Reversed PR curve: from (18,15) up and left toward target (6,6), pixel-identical to M13 6h3a2 2 0 0 1 2 2v7
      const prPath = addExtra(c, "path", {
        d: "M18 15V8A2 2 0 0 0 16 6H13",
        fill: "none",
        stroke: "currentColor",
      });

      ctx.draw(prPath, { duration: 480, delay: 0, mode: "retract-draw", ease: "draw" });
      pulseNodeDot(c, 6, 6, 1.35, ctx, { at: 380, out: 110, hold: 170, back: 170, duration: 840 });
    },
  },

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

  // 87. minus (single clean subtraction stroke left to right)
  minus: {
    rung: 3,
    motionClass: "drawing",
    means: "a minus dash: a clean subtraction stroke",
    says: "The horizontal dash sweeps cleanly from left to right and settles calmly at rest.",
    whyRung: "A single horizontal bar has no sub-parts; drawing the stroke cleanly left to right tells the subtraction mark without scaling (L-33).",
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      ctx.draw(c.querySelector("path"), { duration: 540, mode: "retract-draw", ease: "draw" });
    },
  },

  // 88. minus-circle (outer ring holds whole; inner minus dash sweeps left to right)
  "minus-circle": {
    rung: 3,
    motionClass: "drawing",
    means: "a remove circle: a minus stroke drawn inside a ring",
    says: "The outer ring holds steady while the inner minus stroke sweeps left to right and rests calmly.",
    whyRung: "Matches minus sibling class while keeping the outer ring whole (L-47, L-61).",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      ctx.draw(c.children[1], { duration: 540, mode: "retract-draw", ease: "draw" });
    },
  },

  // 100. paperclip (continuous bent-wire loop trace keeping >=78% ink visible — L-20)
  paperclip: closedLoopTrace({
    getPath: (svg) => shapeContainer(svg).querySelector("path"),
    means: "a paperclip: one continuous bent wire spiral",
    says: "A smooth circuit traces the continuous bent wire from inner loop to outer bend while keeping the clip silhouette intact.",
    duration: 860,
  }),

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

  // 112. project-command (⌘ 4-loop continuous 360° circuit keeping >=78% ink visible — L-20)
  "project-command": closedLoopTrace({
    getPath: (svg) => svg.querySelector("path"),
    means: "a command knot: a continuous four-loop circuit",
    says: "A continuous trace flows smoothly through all four loops while keeping the knot silhouette whole.",
    duration: 880,
  }),

  // 133. square (clean 360° perimeter circuit keeping >=78% ink visible — L-20)
  square: closedLoopTrace({
    getPath: (svg) => svg.querySelector("rect"),
    means: "a rounded square: a clean closed frame",
    says: "A continuous trace glides around all four rounded sides while keeping the square frame intact.",
    duration: 780,
  }),

  // 138. table-2 (frame holds; header rule then column rule draw, and flat monochrome header band briefly tints & breathes)
  "table-2": {
    rung: 2,
    motionClass: "drawing",
    means: "a data table: header and column dividers structure the grid",
    says: "The outer frame holds whole while the header and column dividers draw sequentially and the header row briefly highlights.",
    whyRung: "Combines crisp sequential gridlines with a subtle flat monochrome header band tint (L-22) and calm Ma hold so the header-and-columns structure reads immediately (L-59, L-61).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const parts = explodePath(c.querySelector("path"));
      // Pure-flat header band matching top rounded corners (rx=2) and square y=9 divider, placed behind strokes
      const headerBand = addExtra(c, "path", {
        d: "M5 3H19A2 2 0 0 1 21 5V9H3V5A2 2 0 0 1 5 3Z",
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      c.insertBefore(headerBand, c.firstChild);

      // parts[5] = horizontal header rule (M3 9 h18), parts[2] = vertical column divider (M9 3 v18)
      ctx.draw(parts[5], { duration: 380, delay: 0, mode: "retract-draw", ease: "draw" });
      ctx.draw(parts[2], { duration: 380, delay: 160, mode: "retract-draw", ease: "draw" });
      ctx.track(
        headerBand,
        { opacity: breathe(0.18, { at: 250, out: 140, hold: 190, back: 200 }) },
        800
      );
    },
  },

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

  // 154. x (two diagonals cross sequentially without rotating)
  x: {
    rung: 3,
    motionClass: "drawing",
    means: "a close cross: two strokes cross cleanly",
    says: "The first diagonal draws down-right, followed by the second diagonal crossing down-left without rotating.",
    whyRung: "Crossing an X is a two-stroke drawing act played cleanly in sequence (L-56, L-61).",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const [s1, s2] = explodePath(svg.querySelector("path"));
      drawCrossX(s1, s2, ctx, 680);
    },
  },

  // ---- Release 2 additions (155–175) ----

  // 166. source-dashboard (bar chart sibling, direct local helper — no circular import)
  "source-dashboard": {
    rung: 1,
    motionClass: "drawing",
    means: "a dashboard chart source: columns rise sequentially from the baseline",
    says: "The baseline holds steady while all three bars rise sequentially from bottom to top and settle calmly.",
    whyRung: "Matches bar-chart-3 sibling with identical bar geometry (L-19, L-36, L-47).",
    holds: false,
    duration: 840,
    animate: animateBarChart3,
  },

  // 170. source-visualization (bar chart sibling, direct local helper — no circular import)
  "source-visualization": {
    rung: 1,
    motionClass: "drawing",
    means: "a visualization source: columns rise sequentially from the baseline",
    says: "The baseline holds steady while all three bars rise sequentially from bottom to top and settle calmly.",
    whyRung: "Matches bar-chart-3 and source-dashboard siblings with identical bar geometry (L-19, L-36, L-47).",
    holds: false,
    duration: 840,
    animate: animateBarChart3,
  },

  // 174. task-inline-check (12x12 checkmark ticked cleanly left-to-right with calligraphic cadence)
  "task-inline-check": {
    rung: 3,
    motionClass: "drawing",
    means: "an inline task check: a crisp confirmation tick",
    says: "The inline checkmark strikes down to the corner, pivots, sweeps up to the tip, and rests calmly.",
    whyRung: "Matches check sibling class with calligraphic two-beat cadence (L-47, L-61).",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      tickCheckStroke(svg.querySelector("path"), ctx, { duration: 580, cornerRatio: 0.314 });
    },
  },

  // 175. task-selection-check (24x24 checkmark normalized left-to-right with calligraphic cadence)
  "task-selection-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a selection checkmark: a crisp left-to-right confirmation tick",
    says: "The checkmark ticks cleanly down to the corner, pivots, sweeps up to the tip, and lands on exact rest.",
    whyRung: "Matches check and task-inline-check siblings; reversed path order normalized left-to-right during draw (L-47, L-61).",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const p = svg.querySelector("path");
      if (!p) return;
      // Original path draws right-to-left (m20 6-11 11-5-5); draw left-to-right on stage, rest restores exact original SVG
      p.setAttribute("d", "M4 12l5 5L20 6");
      tickCheckStroke(p, ctx, { duration: 620, cornerRatio: 0.312 });
    },
  },
};
