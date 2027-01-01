/** Open Icon Library stories — category: mechanical ({{groupCount}} icons). */
/**
 * Authored icon animation stories for the mechanical category in @phil8-li/open-icon-library.
 * Pure flat currentColor ink only (L-59..L-62): zero scale() on stroked shapes, zero wrong-way
 * anticipation (L-43), calm apex breathing ("Ma", L-61), and exact rest restoration.
 */

import {
  EASES,
  MOTION,
  SPRINGS,
  addClipRect,
  addExtra,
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
} from "../story-builders.mjs";

const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);

/** Shared helper for `file-code-2` and `source-diff`: page holds while < and > brackets open cleanly. */
function animateFileCodeBrackets(svg, ctx) {
  const c = shapeContainer(svg);
  // [page, fold, left chevron, right chevron]; 1.5u keeps the left chevron's ink >= 0.5u inside the
  // viewBox and the right one clear of the page's bottom edge.
  const leftB = wrapPart(c.children[2], [4.5, 18.5]);
  const rightB = wrapPart(c.children[3], [11.5, 18.5]);
  ctx.track(leftB, { x: lunge(-1.5, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, 740);
  ctx.track(rightB, { x: lunge(1.5, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, 740);
}

/** Shared helper for `link-2` and `source-link`: chain loops clasp inward onto the held center bar (L-43, L-47). */
function animateLinkCoupling(svg, ctx) {
  const c = shapeContainer(svg);
  const [loopA, loopB] = [...c.children];
  if (!loopB) return;
  // Each loop travels toward the other along the axis joining their centres (read from the glyph,
  // so a horizontal pair and a 45-degree pair both clasp inward, never outward). Travel: 1.8u on a
  // horizontal pair; 1.2u (0.85, 0.85) on the diagonal pair, which keeps 2.25u between the bar and
  // each loop's arms and 2.7u between the opposing hook ends.
  const centre = (el) => {
    const b = el.getBBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const a = centre(loopA);
  const b = centre(loopB);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const diagonal = Math.abs(dy) > 0.3 * Math.abs(dx);
  const travel = diagonal ? 1.2 : 1.8;
  const ux = (dx / len) * travel;
  const uy = (dy / len) * travel;
  const gA = wrapPart(loopA, a);
  const gB = wrapPart(loopB, b);
  const clasp = (to) => (Math.abs(to) < 1e-3 ? undefined : lunge(to, { anticipate: 0, out: 170, hold: 160, ease: "out", spring: SPRINGS.home }));
  ctx.track(gA, { x: clasp(ux), y: clasp(uy) }, 740);
  ctx.track(gB, { x: clasp(-ux), y: clasp(-uy) }, 740);
}

/**
 * Shared helper for `pin` and `pin-filled`: thumbtack presses firmly left into the surface at x=2.5,
 * needle shortens cleanly as it sinks in (constant stroke weight), and a flat currentColor pin-shadow
 * tick blooms right at the puncture point and holds while hovered.
 */
function animatePinPress(svg, ctx) {
  const paths = [...svg.querySelectorAll("path")];
  const needle = paths[0]; // M8 12H2.5
  const body = wrapPart(paths[1], [14, 12]);
  const tick = addExtra(svg, "path", {
    d: "M2 12V12",
    fill: "none",
    stroke: "currentColor",
    "stroke-linecap": "round",
    opacity: "0",
  });
  const press = go(-2.6, { dur: 270, ease: "spring", spring: SPRINGS.firm });

  ctx.morph({
    duration: 360,
    onUpdate(_, ms) {
      const dx = press(ms);
      body.style.transform = `translate(${dx.toFixed(3)}px, 0px)`;
      // Keep needle welded to tack body on the right while tip stays planted at x=2.5
      needle.setAttribute("d", `M${(8 + dx).toFixed(2)} 12H2.5`);
      // Flat pin-shadow surface tick appears right as the needle seats firmly
      const tk = EASES.out(clamp01((ms - 95) / 150));
      if (tk <= 0.01) {
        tick.style.opacity = "0";
        tick.setAttribute("d", "M2 12V12");
      } else {
        const half = 3.0 * tk;
        tick.style.opacity = "1";
        tick.setAttribute("d", `M2 ${(12 - half).toFixed(2)}V${(12 + half).toFixed(2)}`);
      }
    },
  });
}
