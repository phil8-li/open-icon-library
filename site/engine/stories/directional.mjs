/** Open Icon Library stories — category: directional (24 icons). */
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
function cardinalArrowStory({ means, says, whyRung, duration = 740 }) {
  return {
    rung: 1,
    motionClass: "directional",
    means,
    says,
    whyRung,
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
function chevronStory({ means, says, whyRung, duration = 720 }) {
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

export const STORIES = {
  ...{
  // 3-6. Core directional arrows
  "arrow-left": cardinalArrowStory({
    means: "a left arrow: it points left",
    says: "The arrowhead leads left with its shaft following smoothly, pauses calmly at peak, and springs home.",
    whyRung: "The arrow already has a head and a shaft, so the head can lead to the left and the shaft can follow. Nothing needs to be added.",
  }),
  },

  ...{
  "arrow-right": cardinalArrowStory({
    means: "a right arrow: it points right",
    says: "The arrowhead leads right with its shaft following smoothly, pauses calmly at peak, and springs home.",
    whyRung: "The head goes first because it is the part that points right. The shaft follows a moment later, so the arrow moves without adding a mark.",
  }),
  },

  ...{
  "arrow-up": cardinalArrowStory({
    means: "an up arrow: it points up",
    says: "The arrowhead leads upward with its shaft following smoothly, pauses calmly at peak, and springs home.",
    whyRung: "Up is the whole message, so the head rises first and the shaft follows it. An added trail would only repeat what the head already says.",
  }),
  },

  ...{
  "arrow-up-right": {
    rung: 1,
    motionClass: "directional",
    means: "a diagonal arrow: it points up and right",
    says: "The diagonal arrowhead leads up-right with its shaft trailing gently, holds a calm breath at peak, and springs home.",
    whyRung: "Arrowhead drives immediately along its 45-degree diagonal with shaft follow-through and apex breath (L-41, L-43, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      const [shaft, head] = explodePath(orig);
      const { tip, tail } = followPair(2.1, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute(
            "d",
            `M${f2(4.5 + dTail)} ${f2(19.5 - dTail)} L${f2(19.5 + dTip)} ${f2(4.5 - dTip)}`
          );
          head.setAttribute(
            "d",
            `M${f2(9 + dTip)} ${f2(4.5 - dTip)} h10.5 V${f2(15 - dTip)}`
          );
        },
      });
    },
  },
  },

  ...{
  // 20-22. Chevrons (same point-lane family as arrows)
  "chevron-down": chevronStory({
    means: "a down chevron: it points downward",
    says: "The chevron apex leads downward while its wings follow into a serene apex breath, then springs home.",
    whyRung: "A chevron is one bent line, so its point can dip while its two ends follow. That shows down without adding a second arrow.",
  }),
  },

  ...{
  "chevron-left": chevronStory({
    means: "a left chevron: it points left",
    says: "The chevron apex leads left while its wings follow into a serene apex breath, then springs home.",
    whyRung: "The point is the part that shows the way, so it moves left first and the two ends follow. The line never bends the other way.",
  }),
  },

  ...{
  "chevron-right": chevronStory({
    means: "a right chevron: it points right",
    says: "The chevron apex leads right while its wings follow into a serene apex breath, then springs home.",
    whyRung: "The point moves right first and the two ends follow, so the same line shows where you go next. No extra mark is needed.",
  }),
  },

  ...{
  // 23. chevrons-up-down (two opposing vertical sort arrows)
  "chevrons-up-down": {
    rung: 1,
    motionClass: "directional",
    means: "an up-down selector: the chevrons point both ways",
    says: "The up chevron leads upward while the down chevron leads downward, both hold a calm opposing breath, then spring home.",
    whyRung: "Opposing chevrons lead simultaneously in their own directions with zero wind-up and a short apex breath.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [up, down] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!up || !down) return;
      // Apexes at y4.5 / y19.5 (ink 3.5 / 20.5): 1.6u keeps 1.9u of margin.
      const drive = lunge(1.6, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const d = drive(ms);
          up.style.transform = Math.abs(d) < 1e-3 ? "" : `translate(0px, ${f2(-d)}px)`;
          down.style.transform = Math.abs(d) < 1e-3 ? "" : `translate(0px, ${f2(d)}px)`;
        },
      });
    },
  },
  },

  ...{
  // 39. corner-down-left (return arrow: vertical drop anchors while horizontal return arm reaches left)
  "corner-down-left": {
    rung: 1,
    motionClass: "directional",
    means: "a return arrow: it drops down and enters left",
    says: "The vertical drop holds anchored while the return arm and arrowhead drive left, breathe calmly, and spring back.",
    whyRung: "Anchoring the vertical stem separates the carriage drop from the active horizontal return stroke (L-41, L-43, L-59, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [stem, head] = [...c.children];
      const drive = lunge(-2.8, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const dx = drive(ms);
          stem.setAttribute("d", `M20 4 v7 a4 4 0 0 1 -4 4 H${f2(4 + dx)}`);
          head.setAttribute("d", `M${f2(9 + dx)} 10 l-5 5 l5 5`);
        },
      });
    },
  },
  },

  ...{
  // 41. corner-up-left (undo: vertical rise anchors while the top arm and arrowhead step back left)
  "corner-up-left": {
    rung: 1,
    motionClass: "directional",
    means: "an undo arrow: it steps back to the left",
    says: "The vertical stem holds anchored while the top arm and arrowhead drive left, breathe calmly, and spring back: the mirror of corner-down-left.",
    whyRung: "Anchoring the stem and bend separates the rise from the active return stroke; the exact vertical mirror of corner-down-left.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [head, track] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!head || !track) return;
      // Tip at x4 (ink x3): -2.2u leaves 0.8u of margin.
      const drive = lunge(-2.2, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const dx = drive(ms);
          track.setAttribute("d", `M20 20v-7a4 4 0 0 0-4-4H${f2(4 + dx)}`);
          head.style.transform = Math.abs(dx) < 1e-3 ? "" : `translate(${f2(dx)}px, 0px)`;
        },
      });
    },
  },
  },

  ...{
  // 45. external-link (window frame holds steady; diagonal arrow reaches out up-right)
  "external-link": {
    rung: 1,
    motionClass: "directional",
    means: "an external link: the arrow exits the window frame",
    says: "The window frame holds steady while the arrow reaches diagonally out up-right, holds a short breath, and springs home.",
    whyRung: "Frame holds completely still while the arrow leads out along its diagonal with the shaft trailing and zero wind-up.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [head, shaft] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!head || !shaft) return;
      const L = shaft.getTotalLength();
      const p0 = shaft.getPointAtLength(0);
      const p1 = shaft.getPointAtLength(L);
      const [outer, inner] = p0.y < p1.y ? [p0, p1] : [p1, p0];
      // Head corner at (20.5,3.5) (ink to 21.5 / 2.5): 1.3u per axis keeps it inside the viewBox.
      const { tip, tail } = followPair(1.3, { out: 165, hold: 155, lag: 28 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          head.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(dTip)}px, ${f2(-dTip)}px)`;
          shaft.setAttribute("d", `M${f2(outer.x + dTip)} ${f2(outer.y - dTip)} L${f2(inner.x + dTail)} ${f2(inner.y - dTail)}`);
        },
      });
    },
  },
  },

  ...{
  // 77. list-collapse (four inward corner marks gather toward the centre)
  "list-collapse": {
    rung: 1,
    motionClass: "directional",
    means: "collapse corners: four corners gather inward",
    says: "All four corner marks step diagonally inward toward the centre together, breathe calmly, and spring back.",
    whyRung: "Each corner moves along its own diagonal toward the centre with zero wind-up; the inner corners keep 2u of white between them.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const marks = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (marks.length < 4) return;
      // Direction of each mark = from its corner toward the centre (read from its bounding box).
      const dirs = marks.map((m) => {
        const b = m.getBBox();
        return [Math.sign(12 - (b.x + b.width / 2)), Math.sign(12 - (b.y + b.height / 2))];
      });
      // 1.0u: the inner corners keep 2u of white (1.5u fused them into a "+" at 16 px).
      const drive = lunge(1.0, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const d = drive(ms);
          marks.forEach((m, i) => {
            m.style.transform = Math.abs(d) < 1e-3 ? "" : `translate(${f2(dirs[i][0] * d)}px, ${f2(dirs[i][1] * d)}px)`;
          });
        },
      });
    },
  },
  },

  ...{
  // 80. mac-app-download (20x20 viewBox: bottom tray holds steady; arrow drops to kiss the tray)
  "mac-app-download": {
    rung: 1,
    motionClass: "directional",
    means: "a download tray: the arrow drops into the tray",
    says: "The bottom tray holds steady while the arrow drops down toward it, pauses calmly, and springs back.",
    whyRung: "Tray holds steady while the arrow drops along its vertical clearance with zero wind-up; endpoints read from the glyph.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      if (parts.length < 3) return;
      const boxes = parts.map((p) => p.getBBox());
      // tray = widest horizontal part, shaft = tallest, head = the rest
      const tray = parts[boxes.reduce((m, b, i) => (b.width > boxes[m].width && b.height < 0.5 ? i : m), 0)];
      const shaft = parts[boxes.reduce((m, b, i) => (b.height > boxes[m].height && b.width < 0.5 ? i : m), 0)];
      const heads = parts.filter((p) => p !== tray && p !== shaft);
      const sb = shaft.getBBox();
      const tb = tray.getBBox();
      // Drop until 1.25u of white remains between the arrow tip's cap and the tray's stroke.
      const dist = Math.max(0.5, tb.y - (sb.y + sb.height) - 2 - 1.25);
      const { tip, tail } = followPair(dist, { out: 165, hold: 155, lag: 26 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M${f2(sb.x)} ${f2(sb.y + dTail)}V${f2(sb.y + sb.height + dTip)}`);
          for (const h of heads) h.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(0px, ${f2(dTip)}px)`;
        },
      });
    },
  },
  },

  ...{
  // 83. map-pin (plants firmly downward onto location; inner aperture settles with landing inertia)
  "map-pin": {
    rung: 1,
    motionClass: "directional",
    means: "a map pin: it plants onto a location",
    says: "The pin lifts off the map, drops onto the spot with a small landing overshoot, and settles exactly in place.",
    whyRung: "A pin drop is the gesture of marking a place: lift (preparation, orthogonal to nothing), fall, land, settle — the whole pin moves as one object.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      const pin = kids.find((el) => el.tagName.toLowerCase() === "path");
      const dot = kids.find((el) => el.tagName.toLowerCase() === "circle");
      if (!pin) return;
      const pb = pin.getBBox();
      const body = wrapPart(dot ? [pin, dot] : [pin], [12, pb.y + pb.height]);
      // Pin drop: it lifts 0.9u off the map (the crown cap stays inside the viewBox), drops onto the spot
      // with a small landing overshoot (+0.9u keeps the tip cap inside) and settles exactly in place.
      const drop = keys([[0, 0], [130, -0.9], [240, 0.9], [320, -0.2], [410, 0], [720, 0]], "inOut");
      ctx.track(body, { y: drop }, 720);
    },
  },
  },

  ...{
  // 90. move (all 4 cardinal arrowheads expand outward while crossed axes stay 100% connected)
  move: {
    rung: 1,
    motionClass: "directional",
    means: "a four-way move tool: arrows reach outward along both axes",
    says: "All four arrowheads expand outward along their connected axes, breathe calmly at full reach, and spring back.",
    whyRung: "Axes extend cleanly with the four arrowheads at constant stroke weight so nothing detaches or scales (L-33, L-41, L-43, L-59, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [vAxis, botHead, rightHead, hAxis, leftHead, topHead] = [...svg.querySelectorAll("path")];
      // Painted stroke radius = 1.0u -> 0.9u displacement keeps ink strictly inside 0.1..23.9 (P1.4)
      const drive = lunge(0.9, { anticipate: 0, out: 170, hold: 150, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const d = drive(ms);
          vAxis.setAttribute("d", `M12 ${f2(2 - d)} V${f2(22 + d)}`);
          botHead.setAttribute("d", `M15 ${f2(19 + d)} l-3 3 l-3 -3`);
          rightHead.setAttribute("d", `M${f2(19 + d)} 9 l3 3 l-3 3`);
          hAxis.setAttribute("d", `M${f2(2 - d)} 12 H${f2(22 + d)}`);
          leftHead.setAttribute("d", `M${f2(5 - d)} 9 l-3 3 l3 3`);
          topHead.setAttribute("d", `M9 ${f2(5 - d)} l3 -3 l3 3`);
        },
      });
    },
  },
  },

  ...{
  // 99. paper-plane (unfolds upper and lower wings along the crease around the fixed nose and inner crease tip)
  "paper-plane": unfoldingPlaneStory({
    kind: "outline",
    means: "a paper plane: its wings unfold along the crease around a fixed nose and fold back to rest",
    says: "The nose and inner crease tip stay locked while the upper wing opens first and the lower wing follows 28 ms later, widening the crease into a crisp V before settling back to rest in 380 ms.",
    whyRung: "Unfolding wings keep the full rounded paper plane recognizable on every frame inside the 24x24 box with constant 2u stroke and zero clipped fragments.",
  }),
  },

  ...{
  // 116. route (folded map plane holds steady; pin above plants downward onto the map)
  route: {
    rung: 1,
    motionClass: "directional",
    means: "a route pin: the destination plants onto the map",
    says: "The folded map holds steady while the pin plants downward onto it, settles its pinpoint calmly, and springs back.",
    whyRung: "Held map base with coupled pin-and-aperture plant matching its map-pin sibling (L-43, L-47, L-52, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const pinBody = wrapPart(c.children[0], [12, 17]);
      const dot = c.children[1];
      // Tip at y=17, map floor at y=22 -> +2.3 lands cleanly at y=19.3 inside the map
      const { body, circle } = pinPlantTracks(2.3, 0.28);

      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          pinBody.style.transform = `translate(0px, ${f2(body(ms))}px)`;
          dot.setAttribute("cy", f2(8 + circle(ms)));
        },
      });
    },
  },
  },

  ...{
  // 121. share (tray holds steady; upward arrow lifts cleanly out of tray — exact opposite of mac-app-download)
  share: {
    rung: 1,
    motionClass: "directional",
    means: "a share tray: the arrow lifts out to share",
    says: "The open tray holds steady while the upward arrow lifts and its shaft draws up out of the tray, breathes at the top, and springs back.",
    whyRung: "Tray holds steady while arrow lifts out along its vector — exact opposite of mac-app-download (L-43, L-47, L-52, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [shaft, head] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!shaft || !head) return;
      // Read the shaft from the glyph: tip (top end) and tail (bottom end, inside the tray).
      const L = shaft.getTotalLength();
      const a = shaft.getPointAtLength(0);
      const b = shaft.getPointAtLength(L);
      const [top, bottom] = a.y < b.y ? [a, b] : [b, a];
      // The tip can only rise ~1u (its cap sits 1u below the top edge), so the lift is told by the
      // shaft: its tail retracts 3u up out of the tray 28 ms behind the tip.
      const rise = -Math.max(0, Math.min(1, top.y - 2));
      const { tip } = followPair(rise, { out: 165, hold: 155, lag: 28 });
      const { tail } = followPair(-3, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M${f2(top.x)} ${f2(top.y + dTip)} V${f2(bottom.y + dTail)}`);
          head.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(0px, ${f2(dTip)}px)`;
        },
      });
    },
  },
  },

  ...{
  // 124. sign-in-door (door frame holds steady; arrow strides right into the doorway cavity)
  "sign-in-door": {
    rung: 1,
    motionClass: "directional",
    means: "a sign-in doorway: the arrow enters through the door",
    says: "The doorway frame holds steady while the arrow strides inside the doorway, pauses calmly inside, and springs back.",
    whyRung: "Frame holds steady while the arrow enters across the x=14 threshold into the doorway with zero wind-up (L-30, L-41, L-43, L-52, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [, head, shaft] = [...svg.querySelectorAll("path")];
      // Tip sits on doorway threshold x=14, back wall at x=22 -> +3.2 strides cleanly into cavity (x=17.2)
      const { tip, tail } = followPair(3.2, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          head.setAttribute("d", `M${f2(9 + dTip)} 7 l5 5 l-5 5`);
          shaft.setAttribute("d", `M${f2(2 + dTail)} 12 H${f2(14 + dTip)}`);
        },
      });
    },
  },
  },

  ...{
  // 148. upload-cloud (cloud holds steady; upward arrow rises smoothly into the cloud canopy)
  "upload-cloud": {
    rung: 1,
    motionClass: "directional",
    means: "cloud upload: the arrow rises into the cloud",
    says: "The cloud holds steady while the upward arrow rises smoothly into its canopy, breathes calmly, and springs home.",
    whyRung: "Cloud holds steady while the arrow rises cleanly into the canopy with shaft follow-through and zero wind-up.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      const [, shaft, head] = explodePath(orig);
      if (!shaft || !head) return;
      // Read the shaft from the glyph itself: bottom end and arrow tip (top end).
      const L = shaft.getTotalLength();
      const a = shaft.getPointAtLength(0);
      const b = shaft.getPointAtLength(L);
      const [bottom, top] = a.y > b.y ? [a, b] : [b, a];
      // Tip rises 3u into the canopy (crown ink at y=2), shaft tail follows 28 ms behind.
      const { tip, tail } = followPair(-3.0, { out: 165, hold: 155, lag: 28 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M${f2(bottom.x)} ${f2(bottom.y + dTail)} V${f2(top.y + dTip)}`);
          head.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(0px, ${f2(dTip)}px)`;
        },
      });
    },
  },
  },

  ...{
  // 158. chat-collapse (opposing diagonal arrows pull inward cleanly without colliding — opposite of chat-expand)
  "chat-collapse": {
    rung: 1,
    motionClass: "directional",
    means: "a collapse-chat toggle: opposing arrows pull inward",
    says: "Both diagonal arrows pull cleanly inward toward center, hold a tight calm breath without colliding, and spring back.",
    whyRung: "Arrowheads pull inward along their exact diagonal with shafts following and zero wind-up — exact opposite of chat-expand.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [shafts, headBL, headTR] = [...svg.querySelectorAll("path")];
      if (!shafts || !headBL || !headTR) return;
      // Head corners (10,14)/(14,10): 0.8u per axis leaves a 3.39u centreline gap (1.4u of white).
      const { tip, tail } = followPair(0.8, { out: 165, hold: 155, lag: 24 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shafts.setAttribute(
            "d",
            `M${f2(10 + dTip)} ${f2(14 - dTip)} L${f2(4 + dTail)} ${f2(20 - dTail)} M${f2(14 - dTip)} ${f2(10 + dTip)} L${f2(20 - dTail)} ${f2(4 + dTail)}`
          );
          headBL.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(dTip)}px, ${f2(-dTip)}px)`;
          headTR.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(-dTip)}px, ${f2(dTip)}px)`;
        },
      });
    },
  },
  },

  ...{
  // 159. chat-expand (opposing diagonal arrows push outward away from center — opposite of chat-collapse)
  "chat-expand": {
    rung: 1,
    motionClass: "directional",
    means: "an expand-chat toggle: opposing arrows push outward",
    says: "Both diagonal arrows push cleanly outward from center with trailing shafts, breathe calmly at full span, and spring back.",
    whyRung: "Arrowheads push outward along their diagonal with shaft follow-through and zero wind-up — exact opposite of chat-collapse.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [shafts, headBL, headTR] = [...svg.querySelectorAll("path")];
      if (!shafts || !headBL || !headTR) return;
      // Head corners sit at (4,20)/(20,4); 1.5u per axis keeps the corner ink 1.5u inside the viewBox.
      const { tip, tail } = followPair(1.5, { out: 165, hold: 155, lag: 26 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shafts.setAttribute(
            "d",
            `M${f2(10 - dTail)} ${f2(14 + dTail)} L${f2(4 - dTip)} ${f2(20 + dTip)} M${f2(14 + dTail)} ${f2(10 - dTail)} L${f2(20 + dTip)} ${f2(4 - dTip)}`
          );
          headBL.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(-dTip)}px, ${f2(dTip)}px)`;
          headTR.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(dTip)}px, ${f2(-dTip)}px)`;
        },
      });
    },
  },
  },

  ...{
  // 160. download-chevron (16x16 viewBox right chevron)
  "download-chevron": {
    rung: 1,
    motionClass: "directional",
    means: "a compact right chevron: it points forward",
    says: "The chevron apex leads right while its wings follow into a calm apex breath, then springs home.",
    whyRung: "Matches the chevron family at 16-unit scale with zero wind-up and a serene apex breath (L-41, L-43, L-47, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      // 1.9 / 16 = 11.9% of the 16x16 box
      const { tip: apex, tail: wing } = followPair(1.9, { out: 165, hold: 150, lag: 22 });

      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const a = apex(ms);
          const w = wing(ms);
          path.setAttribute("d", `M${f2(6 + w)} 3 L${f2(11 + a)} 8 L${f2(6 + w)} 13`);
        },
      });
    },
  },
  },

  ...{
  // 163. paper-plane-filled (unfolds upper and lower wings along the open transparent crease around the fixed nose)
  "paper-plane-filled": unfoldingPlaneStory({
    kind: "filled",
    means: "a filled paper plane: its wings unfold along the open crease around a fixed nose and fold back to rest",
    says: "The nose and inner crease tip stay locked while the upper wing opens first and the lower wing follows 28 ms later, widening the transparent crease before settling back to rest in 380 ms.",
    whyRung: "Exact sibling of paper-plane: unfolding wings preserve the rounded corners and open transparent crease on every frame inside the 24x24 box.",
  }),
  },
};
