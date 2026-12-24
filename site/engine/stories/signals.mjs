/** Open Icon Library stories — category: signals (32 icons). */
/**
 * Pure-flat @matteodotsui storytelling animations for the signals category.
 * Built strictly on the icon-animation skill (Story -> Clarity -> Delight; L-01..L-62):
 * - Pure flat currentColor ink only (zero gradients, glows, shadows, or stroke scaling)
 * - Exact SVG geometry, child indices, subpaths, and pivot origins
 * - Coupled multi-body springs, crisp geometric masks/clips, and calm Ma apex holds
 */

import {
  EASES,
  SPRINGS,
  addClipRect,
  addExtra,
  addMask,
  breathe,
  explodePath,
  go,
  keys,
  lerp,
  lunge,
  settle,
  shapeContainer,
  swing,
  wrapPart,
  wrapWhole,
} from "../story-builders.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";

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

/** Number of `M`/`m` subpaths in a path's `d`. */
function subpathCount(el) {
  return ((el.getAttribute("d") || "").match(/[Mm]/g) || []).length;
}

/**
 * Re-strike a checkmark without blanking it (shared check family voice, see drawing.mjs tickCheckStroke):
 * the downstroke, the turn and the start of the rise (>= 56% of the path by default; framed checks whose
 * ring or shield already reads may keep less) stay; the rest of the rise retracts toward the corner,
 * pauses 25 ms, and strikes up again to the tip. Frame 0 and the end are rest.
 */
function tickRestrike(pathEl, ctx, { duration = 620, delay = 0, keepRatio = 0.56, minKeep = 0.56 } = {}) {
  if (!pathEl || typeof pathEl.getTotalLength !== "function") return null;
  const L = pathEl.getTotalLength();
  if (!L || !Number.isFinite(L)) return null;
  const keep = L * Math.max(keepRatio, minKeep);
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
 * Shared class helper for exclamation alert badges (circle-alert, shield-alert, triangle-alert, download-shield).
 * The badge holds still; the exclamation acts along its own axis: the stem draws up short from below
 * (its top lifts a little) and the dot rises after it, they hold, then the stem strikes back down past
 * its rest length and knocks the dot down past rest before both settle.
 * Stem ends and dot are read from the glyph, so a redrawn badge keeps working.
 */
function exclamationStrike({ topLift = -1.2, pull = -3, strike = 0.5, dotLift = -2, dotRecoil = 0.9, means, says }) {
  return {
    rung: 1,
    motionClass: "signals",
    means,
    says,
    whyRung: "The badge holds still while the exclamation itself acts on its own axis: stem and dot gather upward, the stem strikes down past rest and knocks the dot down (no tilt, no badge motion, constant stroke weight).",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const markPath = kids.slice(1).find((el) => el.tagName.toLowerCase() === "path");
      if (!markPath) return;
      let stemEl = markPath;
      let dotEl = kids.slice(1).find((el) => el.tagName.toLowerCase() === "circle");
      if (subpathCount(markPath) > 1) {
        const parts = explodePath(markPath);
        const lens = parts.map((p) => p.getTotalLength());
        stemEl = parts[lens.indexOf(Math.max(...lens))];
        dotEl = parts.find((p) => p !== stemEl);
      }
      if (!stemEl) return;
      const restD = stemEl.getAttribute("d");
      const b = stemEl.getBBox();
      const x = b.x + b.width / 2;
      const top = timeline([[0, 0], [120, topLift, "out"], [165, topLift], [245, 0, "inOut"]]);
      const bottom = timeline([[0, 0], [120, pull, "out"], [165, pull], [245, strike, "linear"], [400, 0, "inOut"]]);
      ctx.morph({
        duration: 600,
        onUpdate(_u, ms) {
          const dt = top(ms);
          const db = bottom(ms);
          if (Math.abs(dt) < 1e-3 && Math.abs(db) < 1e-3) {
            stemEl.setAttribute("d", restD);
            return;
          }
          stemEl.setAttribute("d", `M${x.toFixed(3)} ${(b.y + dt).toFixed(3)}V${(b.y + b.height + db).toFixed(3)}`);
        },
      });
      if (dotEl) {
        const db = dotEl.getBBox();
        const dot = wrapPart(dotEl, [db.x + db.width / 2, db.y + db.height / 2]);
        // The dot is drawn up after the stem (gathering), then knocked down past rest by the strike.
        ctx.track(dot, { y: timeline([[0, 0], [20, 0], [130, dotLift, "out"], [165, dotLift], [245, dotRecoil, "linear"], [290, dotRecoil], [480, 0, "inOut"]]) }, 600);
      }
    },
  };
}

/**
 * Shared class helper for flask bubbling (flask-conical & source-experiment, L-47).
 * Liquid meniscus ripples softly via ctx.morph while 3 flat bubbles rise from the liquid line up the neck and stay on hover (L-09, L-14).
 */
function flaskBubbleStory({ means, says, whyRung }) {
  return {
    rung: 2,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: true,
    duration: 500,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const meniscus = c.children[1];

      // Liquid meniscus ripples as bubbles nucleate and holds a buoyant arc while hovered
      if (meniscus && meniscus.tagName.toLowerCase() === "path") {
        ctx.morph({
          duration: 480,
          onUpdate(u) {
            const rise = EASES.out(u) * 1.15;
            const env = Math.sin(Math.PI * u) * Math.exp(-1.4 * u);
            const wave = Math.sin(u * Math.PI * 3) * 1.0 * env;
            const d =
              u <= 0.01
                ? "M6.453 15h11.094"
                : `M6.453 15 Q9.2 ${(15 - rise - wave).toFixed(2)} 12 ${(15 - rise * 0.85).toFixed(2)} T17.547 15`;
            meniscus.setAttribute("d", d);
          },
        });
      }

      // Three crisp bubbles nucleate at the y=14.8 liquid line and rise inside the inner cone & neck channel with clean wall clearance
      const bubbles = [
        { cx: 10.6, startY: 14.8, endY: 12.0, r: 1.0, delay: 0 },
        { cx: 12.9, startY: 14.8, endY: 11.2, r: 0.95, delay: 90 },
        { cx: 12.0, startY: 14.8, endY: 5.4, r: 0.78, delay: 170 },
      ];
      for (const b of bubbles) {
        const dot = addExtra(c, "circle", {
          cx: b.cx,
          cy: b.startY,
          r: b.r,
          fill: "currentColor",
          stroke: "none",
          opacity: "0",
        });
        ctx.waapi(
          dot,
          [
            { offset: 0, transform: "translate(0px, 0px)", opacity: 0 },
            { offset: 0.22, opacity: 1 },
            { offset: 1, transform: `translate(0px, ${(b.endY - b.startY).toFixed(2)}px)`, opacity: 1 },
          ],
          { duration: 310, delay: b.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
      }
    },
  };
}

/**
 * Source app artifact (page, fold, sparkle): the page holds while its own sparkle lifts and turns a
 * little, then settles back onto its exact rest pose.
 */
function sourceArtifactStory({ means, says, whyRung }) {
  return {
    rung: 1,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const paths = [...shapeContainer(svg).querySelectorAll("path")];
      const sparkleEl = paths[2];
      if (!sparkleEl) return;
      const b = sparkleEl.getBBox();
      const sparkle = wrapPart(sparkleEl, [b.x + b.width / 2, b.y + b.height / 2]);
      ctx.track(
        sparkle,
        {
          // Up and away from the fold (>=1.5u clear of fold and left wall at the 30-degree pose).
          x: timeline([[0, 0], [150, -1.4, "out"], [210, -1.4], [460, 0, "inOut"]]),
          y: timeline([[0, 0], [150, -0.9, "out"], [210, -0.9], [460, 0, "inOut"]]),
          rotate: timeline([[0, 0], [150, 30, "out"], [210, 30], [460, 0, "inOut"]]),
        },
        620
      );
    },
  };
}

/**
 * Source app document (page, fold, text lines): the page holds while its text lines are rewritten,
 * each keeping its left end (no blank line), in reading order.
 */
function sourceDocStory({ means, says, whyRung }) {
  return {
    rung: 3,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const paths = [...shapeContainer(svg).querySelectorAll("path")];
      if (!paths[2]) return;
      const lines = explodePath(paths[2]);
      const plan = [
        { keep: 0.25, redraw: 140 },
        { keep: 0.2, redraw: 230 },
      ];
      lines.slice(0, 2).forEach((line, i) => {
        const L = line.getTotalLength();
        if (!L) return;
        const { keep, redraw } = plan[i];
        const vis = timeline([[0, 1], [140, keep, "out"], [redraw, keep], [redraw + 240, 1, "inOut"]]);
        ctx.cleanups.push(() => {
          line.style.strokeDasharray = "";
        });
        ctx.morph({
          duration: 620,
          onUpdate(_u, ms) {
            const v = vis(ms);
            line.style.strokeDasharray = v >= 1 - 1e-4 ? "" : `${(v * L).toFixed(3)} ${(L + 4).toFixed(3)}`;
          },
        });
      });
    },
  };
}

/** Filled four-point spark `d` centred at (cx, cy), tip radius r, turned by `deg`. */
function sparkD(cx, cy, r, deg) {
  const k = r * 0.26;
  const a = (deg * Math.PI) / 180;
  const pt = (rad, ang) => `${(cx + rad * Math.cos(ang)).toFixed(3)} ${(cy + rad * Math.sin(ang)).toFixed(3)}`;
  let d = `M${pt(r, a - Math.PI / 2)}`;
  for (let i = 0; i < 4; i++) {
    const tip = a - Math.PI / 2 + ((i + 1) * Math.PI) / 2;
    const mid = tip - Math.PI / 4;
    d += ` Q${pt(k, mid)} ${pt(r, tip)}`;
  }
  return `${d} Z`;
}

/**
 * Shared class helper for 5-point stars (star & star-filled).
 * The star itself holds perfectly still (so it lands exactly on rest); light acts on it:
 * - outline: a filled 4-point spark grows and turns 45° inside, while short 2u glints flash in the
 *   gaps between the arms in pairs (top, sides, bottom) and retire outward.
 * - filled: a flat mask glint sweeps linearly across the solid face, then the two upper glints flash.
 * Centre and radius are read from the star's own bounding box (regular-star geometry).
 */
function starTwinkleStory({ filled = false, means, says, whyRung }) {
  return {
    rung: 2,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: false,
    duration: filled ? 680 : 600,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const starEl = c.querySelector("path");
      if (!starEl) return;
      const bb = starEl.getBBox();
      const R = bb.height / (1 + Math.cos(Math.PI / 5));
      const cx = bb.x + bb.width / 2;
      const cy = bb.y + R;
      const dur = filled ? 680 : 600;

      if (filled) {
        const host = wrapWhole(svg, [12, 12]);
        const { id, mask } = addMask(svg);
        const slash = document.createElementNS(SVG_NS, "line");
        slash.setAttribute("x1", "2");
        slash.setAttribute("y1", "22");
        slash.setAttribute("x2", "22");
        slash.setAttribute("y2", "2");
        slash.setAttribute("stroke", "black");
        slash.setAttribute("stroke-linecap", "round");
        slash.setAttribute("stroke-width", "0");
        mask.appendChild(slash);
        host.setAttribute("mask", `url(#${id})`);
        ctx.morph({
          duration: dur,
          onUpdate(_u, ms) {
            const u = (ms - 110) / 320;
            if (u <= 0 || u >= 1) {
              slash.setAttribute("stroke-width", "0");
              return;
            }
            const t = lerp(-9, 9, u);
            slash.setAttribute("transform", `translate(${t.toFixed(3)} ${t.toFixed(3)})`);
            slash.setAttribute("stroke-width", lerp(2.6, 1.6, u).toFixed(3));
          },
        });
      } else {
        const spark = addExtra(c, "path", { d: "", fill: "currentColor", stroke: "none" });
        const grow = timeline([[0, 0], [60, 0], [160, 2.2, "out"], [290, 2.2], [460, 0, "inOut"]]);
        const turn = timeline([[0, 0], [60, 0], [290, 45, "inOut"]]);
        ctx.morph({
          duration: dur,
          onUpdate(_u, ms) {
            const r = grow(ms);
            spark.setAttribute("d", r < 0.05 ? "" : sparkD(cx, cy, r, turn(ms)));
          },
        });
      }

      // Glints in the gaps between the arms (screen angles; arms point at -90 + 72k degrees).
      const gaps = filled
        ? [
            { deg: -126, at: 330 },
            { deg: -54, at: 390 },
          ]
        : [
            { deg: -126, at: 100 },
            { deg: -54, at: 100 },
            { deg: 162, at: 140 },
            { deg: 18, at: 140 },
            { deg: 90, at: 180 },
          ];
      // Each glint starts where it clears the star's own outline by 1u (2u strokes: 3u centre to centre),
      // found by sampling the path, and is 1.3u long, kept 1u + 0.4u cap room inside the viewBox.
      const SL = starEl.getTotalLength();
      const samples = Array.from({ length: 240 }, (_, i) => starEl.getPointAtLength((SL * i) / 240));
      const clearance = (x, y) => Math.min(...samples.map((q) => Math.hypot(q.x - x, q.y - y)));
      const ty = c === svg ? 0 : (c.transform?.baseVal?.consolidate()?.matrix?.f ?? 0);
      for (const g of gaps) {
        const a = (g.deg * Math.PI) / 180;
        const at = (rad) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
        let r1 = R * 0.6;
        while (r1 < R * 1.2 && clearance(...at(r1)) < 3) r1 += 0.05;
        let r2 = r1 + 1.3;
        const [ex, ey] = at(r2);
        if (ey + ty > 22.6) r2 -= (ey + ty - 22.6) / Math.max(1e-3, Math.sin(a));
        if (ex > 22.6 || ex < 1.4) r2 -= (Math.abs(ex - 12) - 10.6) / Math.max(1e-3, Math.abs(Math.cos(a)));
        if (r2 - r1 < 0.5) continue;
        const p = (rad) => at(rad).map((v) => v.toFixed(3)).join(" ");
        const tick = addExtra(c, "path", { d: "", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round" });
        const head = timeline([[0, 0], [g.at, 0], [g.at + 90, 1, "out"]]);
        const tailT = timeline([[0, 0], [g.at + 170, 0], [g.at + 280, 1, "inOut"]]);
        ctx.morph({
          duration: dur,
          onUpdate(_u, ms) {
            const hb = head(ms);
            const ta = tailT(ms);
            if (hb - ta < 0.02) {
              tick.setAttribute("d", "");
              return;
            }
            tick.setAttribute("d", `M${p(lerp(r1, r2, ta))}L${p(lerp(r1, r2, hb))}`);
          },
        });
      }
    },
  };
}

/**
 * Shared class helper for assistant monograms with a held 4-point spark in their natural notch (L-47, L-14).
 */
function monogramSparkStory({ cx, cy, r = 2.9, letterRotate = 0, letterDy = 0, means, says, whyRung }) {
  const k = +(r * 0.26).toFixed(2);
  const d = `M${cx} ${(cy - r).toFixed(2)} Q${(cx + k).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + r).toFixed(2)} ${cy} Q${(cx + k).toFixed(2)} ${(cy + k).toFixed(2)} ${cx} ${(cy + r).toFixed(2)} Q${(cx - k).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - r).toFixed(2)} ${cy} Q${(cx - k).toFixed(2)} ${(cy - k).toFixed(2)} ${cx} ${(cy - r).toFixed(2)} Z`;
  return {
    rung: 2,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const letterEl = c.children[0];
      if (letterEl && (letterRotate || letterDy)) {
        const letter = wrapPart(letterEl, [12, 12]);
        const tracks = {};
        if (letterRotate) tracks.rotate = go(letterRotate, { dur: 340, ease: "spring", spring: SPRINGS.soft });
        if (letterDy) tracks.y = go(letterDy, { dur: 340, ease: "spring", spring: SPRINGS.soft });
        ctx.track(letter, tracks, 380);
      }
      const spark = addExtra(svg, "path", {
        d,
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      spark.style.transformBox = "view-box";
      spark.style.transformOrigin = `${cx}px ${cy}px`;
      ctx.track(
        spark,
        {
          rotate: go(90, { dur: 340, ease: "spring", spring: SPRINGS.soft }),
          opacity: go(1, { dur: 200, ease: "out" }),
        },
        380
      );
    },
  };
}

export const STORIES = {
  // 9. bell — 2-body coupled pendulum: clapper swings first on its own shorter period and drives the heavier bell shell 55ms later (L-52)
  bell: {
    rung: 1,
    motionClass: "signals",
    means: "a bell: its clapper strikes the shell to ring",
    says: "The clapper launches first on a brisk spring and drives the heavier bell shell 55 ms later, swinging slightly out of phase before both settle.",
    whyRung: "Two coupled physical pendulums: driver first on a shorter period, driven shell second from its crown pivot (L-52).",
    holds: false,
    duration: 940,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      // paths[0] = clapper arc at y=21..22; paths[1] = bell shell crowned at (12, 2.5)
      const clapper = wrapPart(paths[0], [12, 12]);
      const shell = wrapPart(paths[1], [12, 2.5]);

      // Clapper leads right (-deg swings hanging tip right), brisker natural period (240 ms) than the shell (340 ms)
      ctx.track(
        clapper,
        {
          rotate: swing({ peak: -14, period: 240, decay: 0.54, cycles: 3.0, at: 0 }),
          x: swing({ peak: 0.6, period: 240, decay: 0.54, cycles: 3.0, at: 0 }),
        },
        940
      );

      // Shell answers 55ms later from crown pivot on a heavier, slower natural period (310ms)
      ctx.track(
        shell,
        {
          // -9° keeps the swept rim inside the viewBox (-16° left it 1.4u outside at 120 ms)
          rotate: swing({ peak: -9, period: 340, decay: 0.5, cycles: 2.5, at: 55 }),
        },
        940
      );
    },
  },

  // 17. building-2 — lobby door and 4 exact window bays light up cleanly floor-by-floor bottom to top, holding on hover
  "building-2": {
    rung: 2,
    motionClass: "signals",
    means: "an office building: its floors light up",
    says: "The tower holds firm while the ground lobby and upper window bays brighten floor by floor from bottom to top and stay lit on hover.",
    whyRung: "A building has no moving parts; lighting exact lobby and window bays bottom-to-top conveys occupancy in flat ink (L-14).",
    holds: true,
    duration: 460,
    animate(svg, ctx) {
      // Exact window strokes in SVG are at (8.5, 11), (15.5, 11), (8.5, 6.5), (15.5, 6.5); door interior is x=10..14, y=16.8..21
      const lobbyClip = addClipRect(svg, 9.8, 16.6, 4.4, 4.6, 1.4);
      const lobbyGroup = addExtra(svg, "g", { "clip-path": `url(#${lobbyClip})` });
      const lobbyFill = addExtra(lobbyGroup, "rect", {
        x: "9.8",
        y: "16.6",
        width: "4.4",
        height: "4.6",
        fill: "currentColor",
        stroke: "none",
      });
      ctx.waapi(
        lobbyFill,
        [
          { offset: 0, transform: "translate(0px, 4.8px)", opacity: 0 },
          { offset: 0.25, opacity: 1 },
          { offset: 1, transform: "translate(0px, 0px)", opacity: 1 },
        ],
        { duration: 200, delay: 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );

      const baySpecs = [
        { cx: 8.5, cy: 11, delay: 95 },
        { cx: 15.5, cy: 11, delay: 140 },
        { cx: 8.5, cy: 6.5, delay: 220 },
        { cx: 15.5, cy: 6.5, delay: 265 },
      ];
      for (const b of baySpecs) {
        const bx = b.cx - 1.6;
        const by = b.cy - 1.2;
        const clip = addClipRect(svg, bx, by, 3.2, 2.4, 0.6);
        const grp = addExtra(svg, "g", { "clip-path": `url(#${clip})` });
        const pane = addExtra(grp, "rect", {
          x: bx.toFixed(2),
          y: by.toFixed(2),
          width: "3.2",
          height: "2.4",
          rx: "0.6",
          fill: "currentColor",
          stroke: "none",
        });
        ctx.waapi(
          pane,
          [
            { offset: 0, transform: "translate(0px, 2.6px)", opacity: 0 },
            { offset: 0.25, opacity: 1 },
            { offset: 1, transform: "translate(0px, 0px)", opacity: 1 },
          ],
          { duration: 190, delay: b.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
        );
      }
    },
  },

  // 18. calendar — crisp date-picker ring glides across the grid from day 1 to day 2 and settles onto the chosen date (holds: true)
  calendar: {
    rung: 1,
    motionClass: "signals",
    means: "a calendar: a date is picked",
    says: "The calendar holds still while the middle date of the first week swells into a solid selected disc and the other dates step back slightly; it stays picked while hovered.",
    whyRung: "The date dots are the calendar's own marks: growing the picked one into a solid disc (and easing its neighbours smaller) is the selection itself, with nothing sliding across other dates.",
    holds: true,
    duration: 300,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const dates = [...c.querySelectorAll("circle")]
        .filter((el) => (el.getAttribute("fill") || "") !== "none")
        .map((el) => ({ el, x: Number(el.getAttribute("cx")), y: Number(el.getAttribute("cy")), r: Number(el.getAttribute("r")), restR: el.getAttribute("r") }));
      if (!dates.length) return;
      const topY = Math.min(...dates.map((d) => d.y));
      const row = dates.filter((d) => Math.abs(d.y - topY) < 0.01).sort((a, b) => a.x - b.x);
      const pick = row[Math.floor((row.length - 1) / 2)];
      // Clearance: the header rule above the dates and the (shrunken) neighbours, each with a 1u gap.
      let headerY = -Infinity;
      for (const p of [...c.querySelectorAll("path")]) {
        for (const sub of subpathCount(p) > 1 ? explodePath(p) : [p]) {
          const b = sub.getBBox();
          if (b.height < 0.01 && b.y < pick.y) headerY = Math.max(headerY, b.y);
        }
      }
      const shrink = 0.72;
      let rMax = 2.4;
      if (Number.isFinite(headerY)) rMax = Math.min(rMax, pick.y - headerY - 1 - 1);
      for (const d of dates) {
        if (d !== pick) rMax = Math.min(rMax, Math.hypot(d.x - pick.x, d.y - pick.y) - d.r * shrink - 1);
      }
      const k = timeline([[0, 0], [40, 0], [230, 1, "out"]]);
      ctx.morph({
        duration: 300,
        onUpdate(_u, ms) {
          const v = k(ms);
          for (const d of dates) {
            if (v <= 1e-3) d.el.setAttribute("r", d.restR);
            else d.el.setAttribute("r", (d === pick ? lerp(d.r, rMax, v) : lerp(d.r, d.r * shrink, v)).toFixed(3));
          }
        },
      });
    },
  },

  // 24. circle-alert
  "circle-alert": exclamationStrike({
    topLift: -1.2,
    pull: -3,
    strike: 0.5,
    dotRecoil: 0.9,
    means: "an alert badge: it signals attention",
    says: "The ring holds still while the exclamation stem pulls up short from below as the dot rises after it, then strikes back down past its length, and knocks the dot down past rest before both settle.",
  }),

  // 25. circle-check
  "circle-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a checked circle: confirmation ticked inside",
    says: "The circle holds whole while the checkmark's tip draws back partway (the downstroke, turn and most of the rise stay, so it never reads as a chevron or clock hands), pauses, and strikes up again to the tip.",
    whyRung: "Ticking a checkmark is a drawing act; re-striking only the tip keeps a legible tick inside the ring in every frame (check family voice). The change is small because the ring, which must hold still, is most of the ink.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const checkEl = [...c.children].filter((el) => el.tagName.toLowerCase() === "path").pop();
      if (!checkEl) return;
      tickRestrike(checkEl, ctx, { duration: 620, keepRatio: 0.7 });
    },
  },

  // 26. circle-dot — tactile radio click in place: crisp press-in, selected dot bloom, Ma hold, clean return (L-54, L-61)
  "circle-dot": {
    rung: 1,
    motionClass: "signals",
    means: "a radio button: it clicks and selects in place",
    says: "The outer ring holds still while the center dot depresses briefly, blooms into a solid selected fill, holds a calm beat, and returns.",
    whyRung: "A clicked control shows press then answer in place with zero travel or stroke scaling (L-54, L-61).",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const dot = c.children[1];
      if (!dot) return;
      dot.setAttribute("fill", "currentColor");
      // Animate SVG geometric CSS property `r` natively via WAAPI (zero scale(), crisp compositor playback)
      ctx.waapi(
        dot,
        [
          { offset: 0, r: "1px", easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { offset: 0.14, r: "0.55px", easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { offset: 0.36, r: "4.1px", easing: "ease-out" },
          { offset: 0.44, r: "3.9px" },
          { offset: 0.68, r: "3.9px", easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
          { offset: 0.94, r: "1px" },
          { offset: 1, r: "1px" },
        ],
        { duration: 690, easing: "linear", fill: "both" }
      );
    },
  },

  // 28. circle-stop — pure-flat SVG <mask> inner stop-detent press in place (L-54, L-61, works identically on any theme)
  "circle-stop": {
    rung: 1,
    motionClass: "signals",
    means: "a stop button: it is pressed",
    says: "The ring holds still while the solid stop key presses in: all four edges inset together by 1u, hold a beat, and spring back out to rest.",
    whyRung: "A stop key is pressed in place; moving the key's own edges inward in unison (a solid fill, no stroke to scale, no mask, no travel) is the press itself.",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const key = c.querySelector("rect");
      if (!key) return;
      const names = ["x", "y", "width", "height", "rx"];
      const restAttr = names.map((n) => key.getAttribute(n));
      const [x, y, w, h, rx] = restAttr.map((v) => Number(v) || 0);
      const inset = timeline([[0, 0], [100, 1, "out"], [230, 1], [390, 0, "inOut"]]);
      ctx.morph({
        duration: 600,
        onUpdate(_u, ms) {
          const d = inset(ms);
          if (d <= 1e-3) {
            names.forEach((n, i) => (restAttr[i] === null ? key.removeAttribute(n) : key.setAttribute(n, restAttr[i])));
            return;
          }
          key.setAttribute("x", (x + d).toFixed(3));
          key.setAttribute("y", (y + d).toFixed(3));
          key.setAttribute("width", Math.max(0.5, w - 2 * d).toFixed(3));
          key.setAttribute("height", Math.max(0.5, h - 2 * d).toFixed(3));
          if (rx) key.setAttribute("rx", Math.max(0.6, rx - 0.4 * d).toFixed(3));
        },
      });
    },
  },

  // 31. clipboard-check — checkmark ticks onto the board, then the metal top clip snaps down gently to clamp it (L-35)
  "clipboard-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a checklist board: an item is checked off",
    says: "The checkmark re-strikes its rise on the board, then the top clip presses down 0.9u, holds, and lifts back to clamp the completed page.",
    whyRung: "The drawing beat comes first (re-striking the rise, never blank), then the clip's bounded press confirms completion and lands exactly on rest.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const clipEl = kids.find((el) => el.tagName.toLowerCase() === "rect");
      const checkEl = kids.filter((el) => el.tagName.toLowerCase() === "path").pop();
      if (checkEl) tickRestrike(checkEl, ctx, { duration: 600, keepRatio: 0.7 });
      if (clipEl) {
        const b = clipEl.getBBox();
        const clip = wrapPart(clipEl, [b.x + b.width / 2, b.y + b.height / 2]);
        ctx.track(clip, { y: timeline([[0, 0], [410, 0], [510, 0.9, "out"], [570, 0.9], [735, 0, "inOut"]]) }, 780);
      }
    },
  },

  // 44. ellipsis — three dots cascade left-to-right in a clean, fully settled reading wave
  ellipsis: {
    rung: 1,
    motionClass: "signals",
    means: "more options dots: a rhythmic three-dot wave",
    says: "The three dots lift sequentially left to right, breathe briefly at peak, and spring cleanly onto the center line.",
    whyRung: "Three separate filled dots carry a crisp wave with constant dot radius and full settle time.",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const dots = [...svg.querySelectorAll("circle")];
      dots.forEach((dot, idx) => {
        const g = wrapPart(dot, [Number(dot.getAttribute("cx")), 12]);
        ctx.track(
          g,
          {
            y: lunge(-3.0, {
              at: idx * 100,
              anticipate: 0,
              out: 140,
              hold: 70,
              ease: "out",
              spring: SPRINGS.brisk,
            }),
          },
          840
        );
      });
    },
  },

  // 53. flask-conical — liquid meniscus ripples and 3 flat bubbles rise cleanly inside the cone & neck, staying while hovered
  "flask-conical": flaskBubbleStory({
    means: "a lab flask: bubbles rise from the liquid",
    says: "The liquid meniscus ripples softly as three bubbles rise from the liquid line up through the neck and linger on hover.",
    whyRung: "Bubbles emit directly from their source at the liquid line inside the real flask walls and hold on hover (L-09, L-14).",
  }),

  // 67. icon-keyline — 4 orthogonal crosshairs and an inner keyline construction circle draw from center and hold on hover
  "icon-keyline": {
    rung: 2,
    motionClass: "signals",
    means: "an icon keyline grid: construction guides align to the center",
    says: "Four hairline crosshairs and a concentric keyline ring draw outward around the center dot and stay visible on hover.",
    whyRung: "Revealing orthogonal axes plus the keyline circle makes the geometric grid unmistakable at 24 px (L-14, L-59).",
    holds: true,
    duration: 420,
    animate(svg, ctx) {
      const dot = svg.querySelector("circle");
      const axes = [
        "M12 12 L12 4",
        "M12 12 L20 12",
        "M12 12 L12 20",
        "M12 12 L4 12",
      ];
      axes.forEach((d, idx) => {
        const line = addExtra(svg, "path", {
          d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.2",
          "stroke-opacity": "0.55",
          "stroke-linecap": "round",
        });
        if (dot) svg.insertBefore(line, dot);
        ctx.draw(line, { duration: 220, delay: idx * 25, mode: "appear" });
      });

      const keyCircle = addExtra(svg, "path", {
        d: "M12 5.6 A6.4 6.4 0 1 1 11.99 5.6 Z",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.1",
        "stroke-opacity": "0.45",
      });
      if (dot) svg.insertBefore(keyCircle, dot);
      ctx.draw(keyCircle, { duration: 300, delay: 90, mode: "appear" });
    },
  },

  // 69. info — circle holds while the 'i' stem perks slightly and its dot lifts cleanly above it, breathing at peak (L-61)
  info: {
    rung: 1,
    motionClass: "signals",
    means: "an info badge: the 'i' perks up to clarify",
    says: "The outer ring holds steady while the 'i' stem lifts subtly and its dot rises cleanly above it, pausing briefly before settling.",
    whyRung: "Two-part coupled lift on the 'i' keeps the outer ring calm while giving the badge a crisp, readable beat (L-52, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const stem = wrapPart(c.children[1], [12, 14]);
      const dot = wrapPart(c.children[2], [12, 8]);
      ctx.track(
        stem,
        {
          y: lunge(-0.9, { at: 0, anticipate: 0, out: 140, hold: 120, ease: "out", spring: SPRINGS.home }),
        },
        720
      );
      ctx.track(
        dot,
        {
          y: lunge(-2.1, { at: 35, anticipate: 0, out: 150, hold: 130, ease: "out", spring: SPRINGS.brisk }),
        },
        720
      );
    },
  },

  // 74. lightbulb — flat tungsten filament warms up inside the bulb first, then 5 crisp flat rays bloom radially from the crown (holds: true)
  lightbulb: {
    rung: 2,
    motionClass: "signals",
    means: "a lightbulb: its filament ignites and shines",
    says: "A crisp filament draws up inside the bulb glass first, then five pure-flat rays bloom radially from the crown and stay lit on hover.",
    whyRung: "Lighting starts at the source inside the bulb (filament) before rays bloom outward and hold as a hover state (L-09, L-14, L-35).",
    holds: true,
    duration: 440,
    animate(svg, ctx) {
      // Beat 1: Pure-flat filament draws smoothly inside the bulb dome (inner glass centered at 12,10, r=6)
      const filament = addExtra(svg, "path", {
        d: "M10.5 14.8 V11.5 L12 9.9 L13.5 11.5 V14.8",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.5",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
      ctx.draw(filament, { duration: 210, delay: 0, mode: "appear" });

      // Beat 2: Four crisp rays framed around the actual r=7 bulb dome cleanly inside 24x24 painted ink bounds (P1.4)
      const rays = [
        { d: "M5.4 3.8 L4.0 2.4", delay: 110 },
        { d: "M18.6 3.8 L20.0 2.4", delay: 110 },
        { d: "M2.8 9.2 L1.2 9.0", delay: 175 },
        { d: "M21.2 9.2 L22.8 9.0", delay: 175 },
      ];
      for (const r of rays) {
        const ray = addExtra(svg, "path", {
          d: r.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.8",
          "stroke-linecap": "round",
        });
        ctx.draw(ray, { duration: 220, delay: r.delay, mode: "appear" });
      }
    },
  },

  // 85. message-circle — 3 typing dots spring sequentially into the bubble center and stay while hovered (L-14)
  "message-circle": {
    rung: 2,
    motionClass: "signals",
    means: "a chat bubble: a reply is being typed",
    says: "Three typing dots spring cleanly into place left to right inside the speech bubble and stay while hovered.",
    whyRung: "Empty speech bubble gains spring-settled typing dots that hold while hovered (L-14).",
    holds: true,
    duration: 460,
    animate(svg, ctx) {
      [8.0, 11.8, 15.6].forEach((cx, idx) => {
        const dot = addExtra(svg, "circle", {
          cx,
          cy: "11.5",
          r: "1.2",
          fill: "currentColor",
          stroke: "none",
          opacity: "0",
        });
        dot.style.transformBox = "view-box";
        dot.style.transformOrigin = `${cx}px 11.5px`;
        const at = idx * 80;
        ctx.track(
          dot,
          {
            y: settle(0, { from: 2.2, at, spring: SPRINGS.brisk }),
            opacity: keys([[at, 0], [at + 95, 1], [460, 1]], "out"),
          },
          460
        );
      });
    },
  },

  // 86. microphone — 4 crisp sound-wave arcs radiate beside the upper capsule grille (clear of cradle tips at y=10!) and hold on hover
  microphone: {
    rung: 2,
    motionClass: "signals",
    means: "a microphone: it picks up voice waves",
    says: "Two pairs of crisp sound-wave arcs draw symmetrically beside the upper capsule grille, clear of the cradle, and stay while hovered.",
    whyRung: "Sound arcs emit directly from the upper grille without colliding with the cradle and hold on hover (L-09, L-14).",
    holds: true,
    duration: 400,
    animate(svg, ctx) {
      // Capsule sits at x=9..15, y=2..15; cradle tips sit at (5,10) and (19,10) -> keep arcs above y=9.4!
      const arcs = [
        { d: "M5.6 3.6 a3.6 3.6 0 0 0 0 4.4", delay: 0 },
        { d: "M18.4 3.6 a3.6 3.6 0 0 1 0 4.4", delay: 0 },
        { d: "M3.0 2.2 a6.2 6.2 0 0 0 0 7.2", delay: 95 },
        { d: "M21.0 2.2 a6.2 6.2 0 0 1 0 7.2", delay: 95 },
      ];
      for (const a of arcs) {
        const el = addExtra(svg, "path", {
          d: a.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
        });
        ctx.draw(el, { duration: 240, delay: a.delay, mode: "appear" });
      }
    },
  },

  // 103. phone — incoming ring-wave arcs radiate in the open upper-right quadrant on their own rhythm while the handset lifts slightly and rings (L-52)
  phone: {
    rung: 2,
    motionClass: "signals",
    means: "a telephone handset: it rings with incoming sound waves",
    says: "Two sound arcs pulse out from the receiver into the upper-right space while the handset lifts slightly to ring and settles back on the hook.",
    whyRung: "Handset and sound lines move on separate coupled rhythms rather than a rigid whole-glyph wobble (L-09, L-52).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const handset = wrapWhole(svg, [11, 13]);

      // Handset lifts subtly off the hook while ringing with a tight damped oscillation
      ctx.track(
        handset,
        {
          x: breathe(-0.8, { at: 0, out: 120, hold: 340, back: 240 }),
          y: breathe(-0.8, { at: 0, out: 120, hold: 340, back: 240 }),
          rotate: swing({ peak: 11, period: 165, decay: 0.52, cycles: 3.5, at: 30 }),
        },
        840
      );

      // Two crisp flat ring arcs pulse outward from the receiver into the open upper-right quadrant
      const waves = [
        { d: "M13.4 6.4 A5.2 5.2 0 0 1 17.6 10.6", delay: 0 },
        { d: "M13.7 3.2 A8.4 8.4 0 0 1 20.8 10.3", delay: 110 },
      ];
      for (const w of waves) {
        const arc = addExtra(svg, "path", {
          d: w.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
          opacity: "0",
        });
        ctx.waapi(
          arc,
          [
            { offset: 0, opacity: 0 },
            { offset: 0.18, opacity: 1 },
            { offset: 0.42, opacity: 0.25 },
            { offset: 0.65, opacity: 1 },
            { offset: 1, opacity: 0 },
          ],
          { duration: 680, delay: w.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    },
  },

  // 113. qr-code — four viewfinder brackets lock inward around the code while an optical scan line sweeps top to bottom
  "qr-code": {
    rung: 2,
    motionClass: "signals",
    means: "a QR code: viewfinder brackets lock as an optical beam scans",
    says: "The four corner brackets tighten gently onto the code while a crisp scan line sweeps from top to bottom and releases.",
    whyRung: "Exploding the four corner brackets lets the camera frame physically lock onto the target while scanning (L-59).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const firstPath = svg.querySelector("path");
      if (firstPath) {
        // The 16 px master has no brackets. Its corners are the three squares and the group of dots.
        const parts = explodePath(firstPath);
        const corners = parts.length === 4 ? parts : [...svg.querySelectorAll("rect"), parts];
        const dirs = [
          [0.75, 0.75],   // TL
          [-0.75, 0.75],  // TR
          [0.75, -0.75],  // BL
          [-0.75, -0.75], // BR
        ];
        corners.forEach((corner, i) => {
          const [dx, dy] = dirs[i] || [0, 0];
          const g = wrapPart(corner, [12, 12]);
          ctx.track(
            g,
            {
              x: breathe(dx, { at: 0, out: 150, hold: 420, back: 220 }),
              y: breathe(dy, { at: 0, out: 150, hold: 420, back: 220 }),
            },
            820
          );
        });
      }

      const beam = addExtra(svg, "line", {
        x1: "5.5",
        x2: "18.5",
        y1: "5.5",
        y2: "5.5",
        stroke: "currentColor",
        "stroke-width": "1.6",
        "stroke-linecap": "round",
        opacity: "0",
      });
      ctx.waapi(
        beam,
        [
          { offset: 0, transform: "translate(0px, 0px)", opacity: 0 },
          { offset: 0.14, transform: "translate(0px, 0px)", opacity: 1 },
          { offset: 0.78, transform: "translate(0px, 13px)", opacity: 1 },
          { offset: 0.88, transform: "translate(0px, 13px)", opacity: 1 },
          { offset: 1, transform: "translate(0px, 13px)", opacity: 0 },
        ],
        { duration: 720, delay: 60, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
      );
    },
  },

  // 122. shield-alert
  "shield-alert": exclamationStrike({
    topLift: -1.2,
    pull: -3,
    strike: 0.5,
    dotRecoil: 0.9,
    means: "a warning shield: it signals an urgent issue",
    says: "The shield holds still while the exclamation stem pulls up short from below as the dot rises after it, then strikes back down past its length, and knocks the dot down past rest before both settle.",
  }),

  // 123. shield-check
  "shield-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a verified shield: protection confirmed",
    says: "The shield holds firm while the checkmark's tip draws back partway (the downstroke, turn and most of the rise stay, so it never reads as a chevron or clock hands), pauses, and strikes up again to the tip.",
    whyRung: "Ticking a verification mark is a drawing act; re-striking only the rise keeps the tick legible in every frame while the shield holds solid (check family voice).",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const checkEl = [...c.children].filter((el) => el.tagName.toLowerCase() === "path").pop();
      if (!checkEl || checkEl === c.firstElementChild) return;
      tickRestrike(checkEl, ctx, { duration: 620, keepRatio: 0.7 });
    },
  },

  // 127. smartphone — incoming notification pill drops into the screen with a crisp haptic buzz and side vibration ticks (L-52, L-61)
  smartphone: {
    rung: 2,
    motionClass: "signals",
    means: "a smartphone: it buzzes with an incoming notification",
    says: "The handset gives a brief haptic buzz with crisp side ticks as a flat notification pill slides down inside the screen, pauses, and retracts.",
    whyRung: "Replaces rigid whole-glyph wobbling with a real screen notification pill plus separate haptic marks (L-52, L-59, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const body = wrapWhole(svg, [12, 12]);

      // Brief, tight horizontal haptic buzz on arrival
      ctx.track(
        body,
        {
          x: swing({ peak: 0.9, period: 115, decay: 0.48, cycles: 2.5, at: 0 }),
        },
        840
      );

      // Clipped flat notification pill slides down inside the screen cavity (x=7..17, y=6.6..17.4)
      const screenClip = addClipRect(svg, 7, 6.6, 10, 10.8, 1.5);
      const pillGroup = addExtra(svg, "g", { "clip-path": `url(#${screenClip})` });
      const pill = addExtra(pillGroup, "rect", {
        x: "8.2",
        y: "8.0",
        width: "7.6",
        height: "2.4",
        rx: "1.2",
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      pill.style.transformBox = "view-box";
      pill.style.transformOrigin = "12px 9.2px";
      ctx.track(
        pill,
        {
          y: keys([[0, -3.2], [70, -3.2], [230, 0], [560, 0], [740, -3.2], [840, -3.2]], "soft"),
          opacity: keys([[0, 0], [70, 0], [160, 1], [560, 1], [720, 0], [840, 0]], "soft"),
        },
        840
      );

      // Separate flat haptic vibration arcs on left & right flanks (L-52)
      const ticks = [
        "M2.6 8.6 A4.8 4.8 0 0 0 2.6 13.4",
        "M21.4 8.6 A4.8 4.8 0 0 1 21.4 13.4",
      ];
      for (const d of ticks) {
        const arc = addExtra(svg, "path", {
          d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.5",
          "stroke-linecap": "round",
          opacity: "0",
        });
        ctx.waapi(
          arc,
          [
            { offset: 0, opacity: 0 },
            { offset: 0.22, opacity: 1 },
            { offset: 0.55, opacity: 0.3 },
            { offset: 0.78, opacity: 0.9 },
            { offset: 1, opacity: 0 },
          ],
          { duration: 420, delay: 10, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    },
  },

  // 130. source-app-doc
  "source-app-doc": sourceDocStory({
    means: "a source app document: its text is written",
    says: "The page and fold hold still while both text lines draw back toward their left margin and are written out again, top line first.",
    whyRung: "Writing is the document's own act; each line keeps its left end (never a blank page) and redraws in reading order at constant weight.",
  }),

  // 132. sparkles — three stars twinkle in staggered bursts with pure-flat pin-glints in the open corners (L-56, L-61)
  sparkles: {
    rung: 1,
    motionClass: "signals",
    means: "sparkles: stars twinkle in staggered bursts",
    says: "The big star tilts 14 degrees, the small star answers 85 ms later the other way, then the plus glint turns, each pausing and swinging back to rest.",
    whyRung: "Each sparkle twinkles with its own small reversible turn in a staggered cascade; full ink throughout, no added marks, and every part lands exactly on its rest pose.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const paths = [...c.querySelectorAll("path")];
      if (!paths.length) return;
      const stars = subpathCount(paths[0]) > 1 ? explodePath(paths[0]) : [paths[0]];
      const parts = [...stars, ...paths.slice(1)];
      const plan = [
        { deg: 14, at: 0 },
        { deg: -18, at: 85 },
        { deg: 25, at: 170 },
      ];
      parts.slice(0, 3).forEach((el, i) => {
        const b = el.getBBox();
        const g = wrapPart(el, [b.x + b.width / 2, b.y + b.height / 2]);
        const { deg, at } = plan[i];
        ctx.track(g, { rotate: timeline([[0, 0], [at, 0], [at + 160, deg, "out"], [at + 220, deg], [at + 440, 0, "inOut"]]) }, 640);
      });
    },
  },

  // 136. star — crisp 72° 5-fold symmetry twinkle turn + inner 4-point twinkle + 5 flat radial valley glint ticks (L-56)
  star: starTwinkleStory({
    filled: false,
    means: "a star: it twinkles",
    says: "The star holds still while a small solid spark grows and turns inside it and short glints flash in the gaps between its arms, top pair first, then the sides, then the bottom.",
    whyRung: "A star outline cannot sparkle by itself; light is added in the glyph's own 2u ink (an inner spark and gap glints) while the star stays exactly at rest.",
  }),

  // 144. triangle-alert
  "triangle-alert": exclamationStrike({
    topLift: -1,
    pull: -3.2,
    strike: 0.5,
    dotRecoil: 0.5,
    means: "a caution triangle: it signals a warning",
    says: "The triangle holds still while the exclamation stem pulls up short from below as the dot rises after it, then strikes back down past its length, and knocks the dot a little toward the base before both settle.",
  }),

  // 152. wifi-off — diagonal slash slices through while signal tiers lose connection ring-by-ring outer to inner
  "wifi-off": {
    rung: 3,
    motionClass: "signals",
    means: "offline wifi: a diagonal slash severs the signal",
    says: "The diagonal slash strokes cleanly across while the signal arcs dim tier by tier from outer ring to inner ring and recover.",
    whyRung: "Drawing the slash while extinguishing arcs outer-to-inner physically tells the signal being cut off.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // kids: 0=dot, 1=inner, 2=midL, 3=midR, 4=outerL, 5=outerR, 6=slash
      const slash = kids[kids.length - 1];
      ctx.draw(slash, { duration: 640, mode: "retract-draw", ease: "draw" });

      const tiers = [
        { els: [kids[4], kids[5]], delay: 90 },  // outer arcs first
        { els: [kids[2], kids[3]], delay: 175 }, // middle arcs second
        { els: [kids[1]], delay: 255 },          // inner arc third
      ];
      for (const tier of tiers) {
        for (const el of tier.els) {
          if (!el) continue;
          ctx.waapi(
            el,
            [
              { offset: 0, opacity: 1 },
              { offset: 0.25, opacity: 0.26 },
              { offset: 0.68, opacity: 0.26 },
              { offset: 1, opacity: 1 },
            ],
            { duration: 540, delay: tier.delay, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
          );
        }
      }
    },
  },

  // 155. assistant-monogram-cc — paired C letters open in a conversational call-and-response beat and spring back into lockup
  "assistant-monogram-cc": {
    rung: 1,
    motionClass: "signals",
    means: "a CC assistant monogram: paired letters respond together",
    says: "The left C opens slightly with a gentle tilt and the right C echoes 65 ms later before both spring cleanly back into lockup.",
    whyRung: "Two distinct filled letter shapes converse as physical peers with zero stroke scaling (L-52, L-61).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const leftC = wrapPart(c.children[0], [7, 12]);
      const rightC = wrapPart(c.children[1], [17.6, 12]);
      ctx.track(
        leftC,
        {
          x: lunge(-1.1, { at: 0, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
          rotate: lunge(-7, { at: 0, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
        },
        760
      );
      ctx.track(
        rightC,
        {
          x: lunge(1.1, { at: 65, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
          rotate: lunge(7, { at: 65, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
        },
        760
      );
    },
  },

  // 156. assistant-monogram-g — G leans slightly open as a crisp concave 4-point spark lights in its mouth at (20.1, 6.4), holds on hover
  "assistant-monogram-g": monogramSparkStory({
    cx: 20.1,
    cy: 6.4,
    r: 2.85,
    letterRotate: -5.5,
    means: "a G assistant monogram: an AI glint lights in its mouth",
    says: "The G leans open slightly as a crisp four-point spark turns into place inside its mouth and stays lit while hovered.",
    whyRung: "Couples a poised letterform opening with a 20px-legible flat four-point spark held cleanly on hover (L-09, L-14, L-59).",
  }),

  // 157. assistant-monogram-m — matching sibling: M settles slightly down as a crisp concave 4-point spark lights in its V valley at (12, 5.2), holds on hover
  "assistant-monogram-m": monogramSparkStory({
    cx: 12.0,
    cy: 5.2,
    r: 3.3,
    letterDy: 0.9,
    means: "an M assistant monogram: an AI glint lights in its valley",
    says: "The M settles gently as a crisp four-point spark turns into place inside its upper V valley and stays lit while hovered.",
    whyRung: "Matches assistant-monogram-g sibling class with a 20px-legible flat spark held cleanly on hover (L-14, L-47, L-59).",
  }),

  // 161. download-shield — sibling of shield-alert with compound exclamation path exploded into separate stem + dot
  "download-shield": exclamationStrike({
    topLift: -1,
    pull: -2.6,
    strike: 0.5,
    dotRecoil: 0.9,
    means: "a download security shield: it signals a security check",
    says: "The shield holds still while the exclamation stem pulls up short from below as the dot rises after it, then strikes back down past its length, and knocks the dot down past rest before both settle.",
  }),

  // 165. source-app-artifact — self-contained sibling of source-app-doc (L-47)
  "source-app-artifact": sourceArtifactStory({
    means: "a source artifact document: its sparkle twinkles",
    says: "The page and fold hold still while the sparkle on the page lifts up and left, away from the fold, with a 30-degree twist, pauses, and settles back into place.",
    whyRung: "The sparkle is the artifact's own mark; lifting and turning it a little (full ink, constant weight) reads as a twinkle and lands exactly on rest.",
  }),

  // 168. source-experiment — self-contained sibling of flask-conical (L-47)
  "source-experiment": flaskBubbleStory({
    means: "an experiment flask source: bubbles rise from the liquid",
    says: "The liquid meniscus ripples softly as three bubbles rise from the liquid line up through the neck and linger on hover.",
    whyRung: "Matches flask-conical sibling cleanly without cross-module delegation (L-09, L-14, L-47).",
  }),

  // 172. star-filled — self-contained sibling of star with pure-flat diagonal mask glint sweep + 5 radial valley ticks (L-47, L-56)
  "star-filled": starTwinkleStory({
    filled: true,
    means: "a filled star: it gleams",
    says: "The solid star holds still while a narrow flat glint sweeps diagonally across its face, then two short glints flash above its upper arms.",
    whyRung: "A flat mask glint (cut, not painted) shows light moving across the solid face without gradients or tints; two 2u glints confirm the sparkle.",
  }),
};
