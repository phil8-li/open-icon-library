/** Open Icon Library stories — category: directional ({{groupCount}} icons). */
/**
 * Authored icon animation stories for the directional category in @phil8-li/open-icon-library.
 * Built strictly on the icon-animation skill (Story -> Clarity -> Delight; L-41, L-43, L-47, L-50, L-52, L-59, L-61):
 * - Pure flat `currentColor` ink only, constant stroke weight (zero `scale()` on stroked shapes)
 * - Zero opposite-way wind-up (`anticipate: 0` everywhere)
 * - Separate frames, trays, doors, clouds, and maps hold steady while moving arrows act
 * - Serene apex breath ("Ma") before settling cleanly to exact rest
 */

import {
  EASES,
  SPRINGS,
  addClipRect,
  addExtra,
  explodePath,
  keys,
  lunge,
  shapeContainer,
  wrapPart,
} from "../story-builders.mjs";

const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);
const f2 = (n) => n.toFixed(2);

/**
 * Shared physics pair for arrow follow-through (L-43, L-52, L-61):
 * tip/arrowhead leads immediately with zero opposite wind-up; shaft tail trails slightly so the stroke
 * feels drawn forward in pure vector geometry, both meet for a serene apex breath, then spring home together.
 */
function followPair(dist, { out = 165, hold = 155, lag = 28, spring = SPRINGS.home } = {}) {
  const tip = lunge(dist, { anticipate: 0, out, hold, ease: "out", spring });
  const tail = lunge(dist, {
    anticipate: 0,
    at: lag,
    out,
    hold: Math.max(40, hold - lag),
    ease: "out",
    spring,
  });
  return { tip, tail };
}

/** Shared builder for the three straight cardinal arrows (`arrow-left`, `arrow-right`, `arrow-up`). */
function cardinalArrowStory({ means, says, duration = 740 }) {
  return {
    rung: 1,
    motionClass: "directional",
    means,
    says,
    whyRung: "Arrowhead leads immediately along its shaft with zero wind-up, tail follows cleanly into a serene apex breath, and both spring home (L-41, L-43, L-61).",
    holds: false,
    duration,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      const [shaft, head] = explodePath(orig);
      // -1.75u keeps the apex cap inside the viewBox (-2.9 put ink at x=-0.9)
      const { tip, tail } = followPair(-1.75, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M${f2(21 + dTail)} 12 H${f2(3 + dTip)}`);
          head.setAttribute("d", `M${f2(11 + dTip)} 4 l-8 8 l8 8`);
        },
      });
    },
  };
}

/** Shared builder for the 24x24 single-V chevrons (`chevron-down`, `chevron-left`, `chevron-right`). */
function chevronStory({ means, says, duration = 720 }) {
  return {
    rung: 1,
    motionClass: "directional",
    means,
    says,
    whyRung: "The chevron apex leads immediately in its pointing direction while the wings follow into a calm apex breath and spring home (L-41, L-43, L-61).",
    holds: false,
    duration,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const { tip: apex, tail: wing } = followPair(2.8, { out: 165, hold: 150, lag: 22 });

      ctx.morph({
        duration,
        onUpdate(_u, ms) {
          const a = apex(ms);
          const w = wing(ms);
          path.setAttribute("d", `M3 ${f2(7.5 + w)} L12 ${f2(16.5 + a)} L21 ${f2(7.5 + w)}`);
        },
      });
    },
  };
}

/**
 * Shared builder for departing paper planes (L-50):
 * The current plane banks smoothly out along its nose through a clean 24x24 clip while a fresh copy
 * glides in from the opposite edge and levels onto exact rest — never springing home and never leaving a blank frame.
 */
function departingPlaneStory({ dx, dy, bankDeg = -9, enterDeg = 6, enterFrom = [24.5, -2], means, says, whyRung, duration = 700 }) {
  return {
    rung: 1,
    motionClass: "directional",
    means,
    says,
    whyRung,
    holds: false,
    duration,
    animate(svg, ctx) {
      const clipId = addClipRect(svg, 0, 0, 24, 24);
      const kids = [...svg.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      const clipWrap = addExtra(svg, "g", { "clip-path": `url(#${clipId})` });

      const planeOut = addExtra(clipWrap, "g");
      planeOut.style.transformBox = "view-box";
      planeOut.style.transformOrigin = "12px 12px";

      const planeIn = addExtra(clipWrap, "g");
      planeIn.style.transformBox = "view-box";
      planeIn.style.transformOrigin = "12px 12px";

      for (const k of kids) {
        const clone = k.cloneNode(true);
        clone.dataset.fxExtra = "true";
        planeIn.appendChild(clone);
        planeOut.appendChild(k);
      }

      // The fresh plane slides in from just outside the LEFT edge, nearly level. Arriving along the exit
      // diagonal kept its lower half clipped by the bottom edge for ~250 ms (shards at 16 px).
      const [ex, ey] = enterFrom;
      planeIn.style.opacity = "0";
      planeIn.style.transform = `translate(${f2(-ex)}px, ${f2(-ey)}px) rotate(${f2(enterDeg)}deg)`;

      // Thrown, not drifted: the plane is gone by 290 ms while a fresh one enters from 85 ms and lands at
      // 515 ms (the old 410/290 ms timing left only clipped shards on screen for 250–450 ms).
      const exitEnd = 290;
      const enterStart = 85;
      const enterDur = 430;

      ctx.morph({
        duration,
        onUpdate(_u, ms) {
          // Departing plane: starts immediately forward along a subtle curved flight arc coupled to bank angle
          if (ms <= exitEnd) {
            const uOut = clamp01(ms / exitEnd);
            const kOut = 0.45 * uOut + 0.55 * uOut ** 2.2;
            const liftBow = -1.6 * Math.sin(Math.PI * uOut);
            const rotOut = bankDeg * EASES.out(uOut);
            planeOut.style.opacity = "1";
            planeOut.style.transform = `translate(${f2(dx * kOut)}px, ${f2(dy * kOut + liftBow)}px) rotate(${f2(rotOut)}deg)`;
          } else {
            planeOut.style.opacity = "0";
          }

          // Fresh arriving copy: glides smoothly in along a gentle leveling arc onto exact rest
          if (ms < enterStart) {
            planeIn.style.opacity = "0";
          } else if (ms < enterStart + enterDur) {
            const uIn = clamp01((ms - enterStart) / enterDur);
            const kIn = EASES.out(uIn);
            const approachBow = 1.1 * Math.sin(Math.PI * uIn) * (1 - uIn);
            const rotIn = enterDeg * (1 - kIn);
            planeIn.style.opacity = "1";
            planeIn.style.transform = `translate(${f2(-ex * (1 - kIn))}px, ${f2(-ey * (1 - kIn) + approachBow)}px) rotate(${f2(rotIn)}deg)`;
          } else {
            planeIn.style.opacity = "1";
            planeIn.style.transform = "translate(0px, 0px) rotate(0deg)";
          }
        },
      });
    },
  };
}

/** Shared inertial planting trajectory for pin body + inner aperture circle (`map-pin`, `route`). */
function pinPlantTracks(dist, impactAmp = 0.34) {
  const body = lunge(dist, { anticipate: 0, out: 155, hold: 165, ease: "out", spring: SPRINGS.home });
  const circle = (ms) => {
    const b = body(ms);
    // Subtle inertial lag while strictly monotonic downward, gentle landing settle, concentric breath before return
    const lag = ms > 0 && ms < 140 ? -0.16 * Math.sin(Math.PI * (ms / 140)) : 0;
    let dip = 0;
    if (ms > 115 && ms < 270) {
      const u = (ms - 115) / 155;
      dip = impactAmp * Math.sin(Math.PI * u) * Math.exp(-1.7 * u) * 1.5;
    }
    return b + lag + dip;
  };
  return { body, circle };
}
