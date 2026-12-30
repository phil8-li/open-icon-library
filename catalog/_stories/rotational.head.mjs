/** Open Icon Library stories — category: rotational ({{groupCount}} icons). */
/**
 * Authored icon animation stories for the rotational & celestial category in @phil8-li/open-icon-library.
 * Pure-flat monochrome ink standard (currentColor only; zero glows, gradients, 3D shading, or stroke scaling).
 * Built on icon-animation-skill (Story -> Clarity -> Delight; L-59..L-62: Rich Simplicity, Threshold Morph, Ma).
 */

import {
  EASES,
  SPRINGS,
  addClipPath,
  addExtra,
  addMask,
  breathe,
  calmTurn,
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

const f2 = (n) => n.toFixed(2);
const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);

/** Shared helper for circular arrows (refresh-cw / rotate-ccw) with smooth 360° spring lock and subtle tail chase. */
function circularArrowSweep({ dir, means, says, whyRung }) {
  const duration = 820;
  return {
    rung: 1,
    motionClass: "rotational",
    means,
    says,
    whyRung,
    holds: false,
    duration,
    animate(svg, ctx) {
      // One calm revolution in the arrowhead's direction: cruise then decelerate onto exact rest
      // (≈6°/10 ms peak; the old spring spin hit 14°/10 ms and its chasing-tail gap read as a break).
      const c = shapeContainer(svg);
      const head = [...c.children].filter((el) => el.tagName.toLowerCase() === "path")[1];
      const whole = wrapWhole(svg, [12, 12]);
      const turn = calmTurn(dir * 360, 780, 0);
      ctx.track(whole, { rotate: turn }, duration);
      // The head's long wing tip sits 11.7u from the centre, so a full turn sweeps its cap past the
      // viewBox corners. Retract that wing tip 1.5u toward its corner during the first ~30° and
      // restore it over the last ~20° (no scaling, rest geometry untouched at both ends).
      const m = head && (head.getAttribute("d") || "").match(/^M\s*([\d.]+)[\s,]+([\d.]+)(.*)$/);
      if (m) {
        const [x0, y0, rest] = [Number(m[1]), Number(m[2]), m[3]];
        ctx.morph({
          duration,
          onUpdate(_u, ms) {
            const deg = Math.abs(turn(ms));
            const k = deg <= 0 ? 0 : deg < 30 ? deg / 30 : deg > 340 ? Math.max(0, (360 - deg) / 20) : 1;
            const inward = 1.5 * EASES.inOut(k);
            head.setAttribute("d", k > 0 ? `M${x0} ${(y0 + inward).toFixed(2)}${rest.replace(/^\s*v\s*([\d.]+)/, (_s, v) => `v${(Number(v) - inward).toFixed(2)}`)}` : m[0]);
          },
        });
      }
    },
  };
}

/** Shared helper for symmetric '+' arms that turn 90° on a brisk spring with pure-flat radial arm breath (zero scale). */
function animatePlusArms(ctx, { hBar, vBar, cx, cy, baseHalf, peakDelta, peakDeltaV = peakDelta, duration = 680 }) {
  // "Add" = the cross grows: the horizontal arm reaches out first, the vertical answers 45 ms later,
  // both breathe at the larger cross and settle home. The silhouette is a plus in EVERY frame
  // (a 90° turn passes through a × at 45°, which reads as "close").
  const reach = (at, delta) =>
    lunge(delta, { at, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.firm, backWithin: 300 });
  const hTrack = reach(0, peakDelta);
  const vTrack = reach(45, peakDeltaV);
  ctx.morph({
    duration,
    onUpdate(_u, ms) {
      const h = baseHalf + hTrack(ms);
      const v = baseHalf + vTrack(ms);
      hBar.setAttribute("d", `M${(cx - h).toFixed(2)} ${cy}H${(cx + h).toFixed(2)}`);
      vBar.setAttribute("d", `M${cx} ${(cy - v).toFixed(2)}V${(cy + v).toFixed(2)}`);
    },
  });
}
