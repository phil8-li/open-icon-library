/** Open Icon Library stories — category: signals ({{groupCount}} icons). */
/**
 * Pure-flat storytelling animations for the signals category.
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
 * Show the [a, b] share of an added stroke on the story clock (0 = path start, 1 = path end).
 * Nothing is drawn while the share is empty, so a mark arrives and leaves at full ink: length, never opacity.
 */
function emitStroke(el, ctx, span, duration) {
  const L = el.getTotalLength();
  ctx.morph({
    duration,
    onUpdate(_u, ms) {
      const [a, b] = span(ms);
      el.style.visibility = b - a > 0.01 ? "visible" : "hidden";
      el.style.strokeDasharray = `${((b - a) * L).toFixed(3)} ${(L + 4).toFixed(3)}`;
      el.style.strokeDashoffset = `${(-a * L).toFixed(3)}`;
    },
  });
}

/**
 * Framed confirmation (circle-check, shield-check): the nib bears down on the turn of the tick, the frame gives
 * way 35 ms later, and both come up again as the tip strikes. The tick moves 1u, its frame `press`.
 */
function tickPress(svg, ctx, { press = 0.55, duration = 640 } = {}) {
  const kids = [...shapeContainer(svg).children];
  const checkEl = kids.filter((el) => el.tagName.toLowerCase() === "path").pop();
  const frameEl = kids.find((el) => el !== checkEl);
  if (!checkEl || !frameEl) return;
  tickRestrike(checkEl, ctx, { duration: 620, keepRatio: 0.7 });
  const frame = wrapPart(frameEl, [12, 12]);
  const tick = wrapPart(checkEl, [12, 12]);
  ctx.track(tick, { y: timeline([[0, 0], [130, 1], [170, 1], [340, -0.3], [480, 0]]) }, duration);
  ctx.track(frame, { y: timeline([[0, 0], [35, 0], [165, press], [205, press], [390, -0.2], [540, 0]]) }, duration);
}

/**
 * Shared class helper for exclamation alert badges (circle-alert, shield-alert, triangle-alert, download-shield).
 * The exclamation drives and the badge answers. The stem draws up short from below
 * (its top lifts a little) and the dot rises after it, they hold, then the stem strikes back down past
 * its rest length, knocks the dot down past rest, and the blow drops the badge by `recoil` 60 ms later.
 * Stem ends and dot are read from the glyph, so a redrawn badge keeps working.
 */
function exclamationStrike({ topLift = -1.2, pull = -3, strike = 0.5, dotLift = -2, dotRecoil = 0.9, recoil = 0.6, means, says }) {
  return {
    rung: 1,
    motionClass: "signals",
    means,
    says,
    whyRung: "An alert is a blow that is felt: stem and dot gather upward, the stem strikes down past rest, and the badge takes the hit as one rigid part (no tilt, constant stroke weight).",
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
      // The blow lands at 245 ms and the badge is at its lowest at 305 ms: one rigid drop, then a slow return.
      const badge = wrapPart(kids[0], [12, 12]);
      ctx.track(badge, { y: timeline([[0, 0], [110, -0.3], [165, -0.3], [215, 0], [305, recoil], [345, recoil], [540, 0]]) }, 600);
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
 * Source app document (page, fold, text lines): the sheet feeds up a notch while its text lines are rewritten,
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
      // The sheet feeds up one notch; the lines stay under the pen, as on a typewriter.
      const sheet = wrapPart([paths[0], paths[1]], [12, 12]);
      ctx.track(sheet, { y: timeline([[0, 0], [140, -0.6], [230, -0.6], [440, 0]]) }, 620);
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
