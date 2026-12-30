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
  SPRINGS,
  explodePath,
  keys,
  lunge,
  shapeContainer,
  wrapPart,
} from "../story-builders.mjs";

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

const PLANE_KEYS = {
  upper: [[0, 0], [115, 1], [153, 1], [290, -0.09], [362, 0]],
  lower: [[0, 0], [28, 0], [150, 1], [173, 1], [322, -0.06], [380, 0]],
};

const PLANE_FILLED_REST =
  "M6.355 12.444L2.422 8.677A3.608 3.608 0 0 1 4.923 2.463L20.003 2.488A3.608 3.608 0 0 1 23.098 7.939L15.334 20.997A3.608 3.608 0 0 1 8.734 20.035L7.27 14.224L16.473 9.004A1 1 0 0 0 15.486 7.265L6.355 12.444Z";

const PLANE_OUTLINE_REST =
  "M6.9 13 3.1 9.4A3.15 3.15 0 0 1 5.1 3.5L19.5 3.52A3.15 3.15 0 0 1 22.04 8L14.55 20.4A3.15 3.15 0 0 1 9.1 19.6L6.9 13ZM6.9 13L15.8 8";

const pNum = (v) => String(Number(v.toFixed(3)));
const pAt = ([x, y]) => `${pNum(x)} ${pNum(y)}`;
const pMove = ([x, y], [dx, dy], k) => [x + dx * k, y + dy * k];

/** Smoothstep `3u^2 - 2u^3` between neighboring `[ms, value]` keys, exact on every key. */
function smoothKeys(table, ms) {
  if (ms <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [t0, v0] = table[i - 1];
    const [t1, v1] = table[i];
    if (ms === t1) return v1;
    if (ms < t1) {
      const u = (ms - t0) / (t1 - t0);
      return v0 + (v1 - v0) * u * u * (3 - 2 * u);
    }
  }
  return table[table.length - 1][1];
}

function pNormal(a, b, r) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  return [(dy / length) * r, (-dx / length) * r];
}

function pTangent(p, c, r, side) {
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  const angle = Math.atan2(dy, dx) + side * Math.acos(r / Math.hypot(dx, dy));
  return [c[0] + r * Math.cos(angle), c[1] + r * Math.sin(angle)];
}

function pRot([x, y], [cx, cy], deg) {
  if (deg === 0) return [x, y];
  const rad = (deg * Math.PI) / 180;
  const ca = Math.cos(rad);
  const sa = Math.sin(rad);
  const dx = x - cx;
  const dy = y - cy;
  return [cx + dx * ca - dy * sa, cy + dx * sa + dy * ca];
}

/** Filled paper plane: unfold upper and lower wings around fixed nose and inner crease, keeping the open transparent notch. */
function planeFilledWings(restD, upper, lower) {
  if (upper === 0 && lower === 0) return restD;
  const r = 3.608;
  const nose = [19.99623, 6.09599];
  const p = pMove([6.355, 12.444], [-0.95, -1.52], upper);
  const cu = pMove([4.91728, 6.071], [0.12674, -1.81167], upper);
  const q = pMove([7.27, 14.224], [1.18, 1.24], lower);
  const cl = pMove([12.23262, 19.15334], [1.75927, 0.26787], lower);
  const top = pNormal(cu, nose, r);
  const side = pNormal(nose, cl, r);
  const arc = `A${r} ${r} 0 0 1 `;
  return (
    `M${pAt(p)}L${pAt(pTangent(p, cu, r, 1))}${arc}${pAt(pMove(cu, top, 1))}L${pAt(pMove(nose, top, 1))}${arc}${pAt(pMove(nose, side, 1))}` +
    `L${pAt(pMove(cl, side, 1))}${arc}${pAt(pTangent(q, cl, r, -1))}L${pAt(q)}L16.473 9.004A1 1 0 0 0 15.486 7.265L${pAt(p)}Z`
  );
}

/** Outline paper plane: unfold upper and lower wings rigidly around fixed nose circle and fixed inner crease tip (15.8, 8). */
function planeOutlineWings(restD, upper, lower) {
  if (upper === 0 && lower === 0) return restD;
  const nose = [19.19164, 6.65487];
  const upperDeg = 6.65;
  const lowerDeg = -6.49;
  const au = upperDeg * upper;
  const al = lowerDeg * lower;
  const u1 = pRot([3.1, 9.4], nose, au);
  const u2 = pRot([5.1, 3.5], nose, au);
  const n1 = pRot([19.5, 3.52], nose, au);
  const n2 = pRot([22.04, 8], nose, al);
  const l1 = pRot([14.55, 20.4], nose, al);
  const l2 = pRot([9.1, 19.6], nose, al);
  const arc = "A3.15 3.15 0 0 1 ";
  if (upper <= 0 && lower <= 0) {
    return `M6.9 13 ${pAt(u1)}${arc}${pAt(u2)}L${pAt(n1)}${arc}${pAt(n2)}L${pAt(l1)}${arc}${pAt(l2)}L6.9 13ZM6.9 13L15.8 8`;
  }
  const pu = pRot([6.9, 13], nose, upperDeg * Math.max(0, upper));
  const ql = pRot([6.9, 13], nose, lowerDeg * Math.max(0, lower));
  return `M${pAt(pu)}L${pAt(u1)}${arc}${pAt(u2)}L${pAt(n1)}${arc}${pAt(n2)}L${pAt(l1)}${arc}${pAt(l2)}L${pAt(ql)}L15.8 8L${pAt(pu)}Z`;
}

/** Shared builder for unfolding paper planes (`paper-plane`, `paper-plane-filled`): 380 ms wing unfold around fixed nose and inner crease. */
function unfoldingPlaneStory({ kind, means, says, whyRung, duration = 380 }) {
  const expectedRest = kind === "filled" ? PLANE_FILLED_REST : PLANE_OUTLINE_REST;
  const shapeAt = kind === "filled" ? planeFilledWings : planeOutlineWings;
  return {
    rung: 1,
    motionClass: "directional",
    means,
    says,
    whyRung,
    holds: false,
    duration,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const rest = path.getAttribute("d");
      if (rest !== expectedRest) return;
      ctx.morph({
        duration,
        onUpdate(_u, ms) {
          const upper = smoothKeys(PLANE_KEYS.upper, ms);
          const lower = smoothKeys(PLANE_KEYS.lower, ms);
          path.setAttribute("d", shapeAt(rest, upper, lower));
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
