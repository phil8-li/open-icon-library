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
  EASES,
  SPRINGS,
  addClipRect,
  addExtra,
  explodePath,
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
      const { tip, tail } = followPair(-2.9, { out: 165, hold: 155, lag: 28 });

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
function departingPlaneStory({ dx, dy, bankDeg = -9, enterDeg = 6, means, says, whyRung, duration = 920 }) {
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

      planeIn.style.opacity = "0";
      planeIn.style.transform = `translate(${f2(-dx)}px, ${f2(-dy)}px) rotate(${f2(enterDeg)}deg)`;

      const exitEnd = 410;
      const enterStart = 290;
      const enterDur = 580; // lands at 870ms, holds exact identity to 920ms

      ctx.morph({
        duration,
        onUpdate(_u, ms) {
          // Departing plane: starts immediately forward along a subtle curved flight arc coupled to bank angle
          if (ms <= exitEnd) {
            const uOut = clamp01(ms / exitEnd);
            const kOut = 0.25 * uOut + 0.75 * uOut ** 2.4;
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
            planeIn.style.transform = `translate(${f2(-dx * (1 - kIn))}px, ${f2(-dy * (1 - kIn) + approachBow)}px) rotate(${f2(rotIn)}deg)`;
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

export const STORIES = {
  // 3-6. Core directional arrows
  "arrow-left": cardinalArrowStory({
    means: "a left arrow: it points left",
    says: "The arrowhead leads left with its shaft following smoothly, pauses calmly at peak, and springs home.",
  }),

  "arrow-right": cardinalArrowStory({
    means: "a right arrow: it points right",
    says: "The arrowhead leads right with its shaft following smoothly, pauses calmly at peak, and springs home.",
  }),

  "arrow-up": cardinalArrowStory({
    means: "an up arrow: it points up",
    says: "The arrowhead leads upward with its shaft following smoothly, pauses calmly at peak, and springs home.",
  }),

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

  // 20-22. Chevrons (same point-lane family as arrows)
  "chevron-down": chevronStory({
    means: "a down chevron: it points downward",
    says: "The chevron apex leads downward while its wings follow into a serene apex breath, then springs home.",
  }),

  "chevron-left": chevronStory({
    means: "a left chevron: it points left",
    says: "The chevron apex leads left while its wings follow into a serene apex breath, then springs home.",
  }),

  "chevron-right": chevronStory({
    means: "a right chevron: it points right",
    says: "The chevron apex leads right while its wings follow into a serene apex breath, then springs home.",
  }),

  // 23. chevrons-up-down (two opposing vertical sort arrows)
  "chevrons-up-down": {
    rung: 1,
    motionClass: "directional",
    means: "opposing sort arrows: one points down, the other up",
    says: "The left arrow drives down while the right arrow drives up, both hold a calm opposing breath, then spring home.",
    whyRung: "Opposing arrowheads lead simultaneously in opposite directions with zero wind-up and a serene apex breath (L-41, L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [leftHead, leftShaft, rightHead, rightShaft] = [...c.children];
      // Inside scale(1.1111): 2.2 local units = 2.44 viewBox units (10.2% of 24px)
      const { tip, tail } = followPair(2.2, { out: 165, hold: 155, lag: 26 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          // Left arrow drives downward (+y)
          leftHead.setAttribute("d", `M3 ${f2(16 + dTip)} l4 4 l4 -4`);
          leftShaft.setAttribute("d", `M7 ${f2(20 + dTip)} V${f2(4 + dTail)}`);
          // Right arrow drives upward (-y)
          rightHead.setAttribute("d", `M21 ${f2(8 - dTip)} l-4 -4 l-4 4`);
          rightShaft.setAttribute("d", `M17 ${f2(4 - dTip)} V${f2(20 - dTail)}`);
        },
      });
    },
  },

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

  // 41. corner-up-left (undo U-turn arrow: top arm drives left while bottom tail feeds into the U-turn arc)
  "corner-up-left": {
    rung: 1,
    motionClass: "directional",
    means: "an undo arrow: it steps back around a U-turn",
    says: "The arrowhead pulls left along the top arm as the lower tail feeds around the U-turn bend, pauses calmly, and springs back.",
    whyRung: "Pulling the ribbon around the anchored semicircle conveys stepping back in pure constant-weight geometry (L-43, L-59, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [head, track] = [...c.children];
      // Inside scale(1.25): -2.3 local units = -2.875 viewBox units (12.0% of 24px)
      const drive = lunge(-2.3, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const dx = drive(ms);
          head.setAttribute("d", `M${f2(9 + dx)} 14 L${f2(4 + dx)} 9 l5 -5`);
          track.setAttribute(
            "d",
            `M${f2(4 + dx)} 9 H14.5 a5.5 5.5 0 0 1 5.5 5.5 a5.5 5.5 0 0 1 -5.5 5.5 H${f2(11 - dx * 0.55)}`
          );
        },
      });
    },
  },

  // 45. external-link (window frame holds steady; diagonal arrow reaches out up-right)
  "external-link": {
    rung: 1,
    motionClass: "directional",
    means: "an external link: the arrow exits the window frame",
    says: "The window frame holds steady while the arrow reaches diagonally out up-right, holds a serene breath, and springs home.",
    whyRung: "Frame holds completely still while the arrow leads out along its diagonal with zero wind-up (L-30, L-41, L-43, L-52, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [head, shaft] = [...c.children];
      // Inside scale(1.1111): 2.15 local units = 2.39 viewBox per axis (3.38 diagonal = 14.1% of 24px)
      const { tip, tail } = followPair(2.15, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          head.setAttribute("d", `M${f2(15 + dTip)} ${f2(3 - dTip)} h6 v6`);
          shaft.setAttribute(
            "d",
            `M${f2(10 + dTail)} ${f2(14 - dTail)} L${f2(21 + dTip)} ${f2(3 - dTip)}`
          );
        },
      });
    },
  },

  // 77. list-collapse (4 inward corner arrows gather cleanly toward center along diagonals)
  "list-collapse": {
    rung: 1,
    motionClass: "directional",
    means: "collapse corners: four arrows gather inward",
    says: "All four corner arrows gather smoothly inward toward center with trailing shafts, breathe calmly, and spring back.",
    whyRung: "Each arrowhead drives immediately inward along its diagonal with clean central clearance and zero wind-up (L-41, L-43, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [br, bl, tr, tl] = [...c.children];
      // Inside scale(1.1111): 1.75 local units = 1.94 viewBox per axis (2.75 diagonal), keeps crisp center gap
      const { tip, tail } = followPair(1.75, { out: 165, hold: 155, lag: 26 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          // [0] bottom-right -> up-left (-, -)
          br.setAttribute(
            "d",
            `M${f2(15 - dTip)} ${f2(15 - dTip)} L${f2(21 - dTail)} ${f2(21 - dTail)} M${f2(15 - dTip)} ${f2(15 - dTip)} v4.8 M${f2(15 - dTip)} ${f2(15 - dTip)} h4.8`
          );
          // [1] bottom-left -> up-right (+, -)
          bl.setAttribute(
            "d",
            `M${f2(9 + dTip)} ${f2(19.8 - dTip)} V${f2(15 - dTip)} H${f2(4.2 + dTip)} M${f2(9 + dTip)} ${f2(15 - dTip)} L${f2(3 + dTail)} ${f2(21 - dTail)}`
          );
          // [2] top-right -> down-left (-, +)
          tr.setAttribute(
            "d",
            `M${f2(15 - dTip)} ${f2(4.2 + dTip)} V${f2(9 + dTip)} h4.8 M${f2(15 - dTip)} ${f2(9 + dTip)} L${f2(21 - dTail)} ${f2(3 + dTail)}`
          );
          // [3] top-left -> down-right (+, +)
          tl.setAttribute(
            "d",
            `M${f2(9 + dTip)} ${f2(4.2 + dTip)} V${f2(9 + dTip)} H${f2(4.2 + dTip)} M${f2(9 + dTip)} ${f2(9 + dTip)} L${f2(3 + dTail)} ${f2(3 + dTail)}`
          );
        },
      });
    },
  },

  // 80. mac-app-download (20x20 viewBox: bottom tray holds steady; arrow drops to kiss the tray)
  "mac-app-download": {
    rung: 1,
    motionClass: "directional",
    means: "a download tray: the arrow drops into the tray",
    says: "The bottom tray holds steady while the arrow drops cleanly down to meet it, pauses calmly, and springs back.",
    whyRung: "Tray holds steady while the arrow drops along its exact vertical clearance with zero wind-up (L-30, L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      // Tip at y=11.5, tray at y=15.5, stroke=1.75 -> +2.25 drops tip to y=13.75 (clean kiss, zero overlap)
      const { tip, tail } = followPair(2.25, { out: 165, hold: 155, lag: 26 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          path.setAttribute(
            "d",
            `M10 ${f2(2.5 + dTail)} V${f2(11.5 + dTip)} M10 ${f2(11.5 + dTip)} l3.25 -3.25 M10 ${f2(11.5 + dTip)} L6.75 ${f2(8.25 + dTip)} M4 15.5 h12`
          );
        },
      });
    },
  },

  // 83. map-pin (plants firmly downward onto location; inner aperture settles with landing inertia)
  "map-pin": {
    rung: 1,
    motionClass: "directional",
    means: "a map pin: it plants onto a location",
    says: "The pin plants firmly downward while its inner pinpoint settles with subtle weight, holds calmly, and springs home.",
    whyRung: "First move goes strictly downward in the pinning direction, with coupled inner-dot inertia and apex breath (L-43, L-52, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const pinBody = wrapPart(c.children[0], [12, 22]);
      const dot = c.children[1];
      const { body, circle } = pinPlantTracks(2.4, 0.34);

      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          pinBody.style.transform = `translate(0px, ${f2(body(ms))}px)`;
          dot.setAttribute("cy", f2(10 + circle(ms)));
        },
      });
    },
  },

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

  // 99. paper-plane (banks smoothly out through clip while a fresh copy glides in from lower-left — L-50)
  "paper-plane": departingPlaneStory({
    // Nose crease (8.5,12.9) -> (15.7,8.4) = unit (+0.848, -0.530); distance 30 clears 24x24 clip completely
    dx: 25.44,
    dy: -15.9,
    bankDeg: -9,
    enterDeg: 6,
    means: "a paper plane: it banks out along its nose as a fresh plane glides in",
    says: "The plane banks smoothly out top-right through the frame while a fresh copy glides in from lower-left and levels to rest.",
    whyRung: "Departing objects never bounce home: it banks out cleanly through a clip as a fresh copy glides in with no blank gap (L-43, L-46, L-50).",
  }),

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

  // 121. share (tray holds steady; upward arrow lifts cleanly out of tray — exact opposite of mac-app-download)
  share: {
    rung: 1,
    motionClass: "directional",
    means: "a share tray: the arrow lifts out to share",
    says: "The open tray holds steady while the upward arrow lifts smoothly out of it, breathes calmly at peak, and springs back.",
    whyRung: "Tray holds steady while arrow lifts out along its vector — exact opposite of mac-app-download (L-43, L-47, L-52, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [shaft, head] = [...c.children];
      // Painted stroke radius = 1.0u -> -0.9u lift keeps arrow tip ink strictly inside y >= 0.1 (P1.4)
      const { tip, tail } = followPair(-0.9, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M12 ${f2(2 + dTip)} V${f2(15 + dTail)}`);
          head.setAttribute("d", `M16 ${f2(6 + dTip)} l-4 -4 l-4 4`);
        },
      });
    },
  },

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

  // 148. upload-cloud (cloud holds steady; upward arrow rises smoothly into the cloud canopy)
  "upload-cloud": {
    rung: 1,
    motionClass: "directional",
    means: "cloud upload: the arrow rises into the cloud",
    says: "The cloud holds steady while the upward arrow rises smoothly into its canopy, breathes calmly, and springs home.",
    whyRung: "Cloud holds steady while the arrow rises cleanly into the canopy with shaft follow-through and zero wind-up (L-30, L-41, L-43, L-52, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      const [, shaft, head] = explodePath(orig);
      // Tip at y=12, cloud crown at y=3 -> -3.0 rises to y=9 centered cleanly inside the cloud
      const { tip, tail } = followPair(-3.0, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M12 ${f2(22 + dTail)} V${f2(12 + dTip)}`);
          head.setAttribute("d", `M8 ${f2(16 + dTip)} l4 -4 l4 4`);
        },
      });
    },
  },

  // 158. chat-collapse (opposing diagonal arrows pull inward cleanly without colliding — opposite of chat-expand)
  "chat-collapse": {
    rung: 1,
    motionClass: "directional",
    means: "a collapse-chat toggle: opposing arrows pull inward",
    says: "Both diagonal arrows pull cleanly inward toward center, hold a tight calm breath without colliding, and spring back.",
    whyRung: "Arrowheads pull inward along their exact diagonal clearance with zero wind-up — exact opposite of chat-expand (L-41, L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [shafts, rawBL, rawTR] = [...svg.querySelectorAll("path")];
      // Wrap rotated arrowheads so their SVG rotate(180 ...) attributes stay intact
      const headBL = wrapPart(rawBL, [7.5, 16.5]);
      const headTR = wrapPart(rawTR, [16.5, 7.5]);
      // Rotated head tips at (10,14)/(14,10) -> 0.8u per axis keeps ~3.39u centerline (~1.1 CSS px ink gap at 16px, P1.4)
      const { tip, tail } = followPair(0.8, { out: 165, hold: 155, lag: 24 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shafts.setAttribute(
            "d",
            `M${f2(9 + dTip)} ${f2(15 - dTip)} L${f2(5 + dTail)} ${f2(19 - dTail)} M${f2(15 - dTip)} ${f2(9 + dTip)} L${f2(19 - dTail)} ${f2(5 + dTail)}`
          );
          headBL.style.transform = `translate(${f2(dTip)}px, ${f2(-dTip)}px)`;
          headTR.style.transform = `translate(${f2(-dTip)}px, ${f2(dTip)}px)`;
        },
      });
    },
  },

  // 159. chat-expand (opposing diagonal arrows push outward away from center — opposite of chat-collapse)
  "chat-expand": {
    rung: 1,
    motionClass: "directional",
    means: "an expand-chat toggle: opposing arrows push outward",
    says: "Both diagonal arrows push cleanly outward from center with trailing shafts, breathe calmly at full span, and spring back.",
    whyRung: "Arrowheads push outward along their diagonal with shaft follow-through and zero wind-up — exact opposite of chat-collapse (L-41, L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [shafts, headBL, headTR] = [...svg.querySelectorAll("path")];
      const { tip, tail } = followPair(2.0, { out: 165, hold: 155, lag: 26 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shafts.setAttribute(
            "d",
            `M${f2(9 - dTail)} ${f2(15 + dTail)} L${f2(5 - dTip)} ${f2(19 + dTip)} M${f2(15 + dTail)} ${f2(9 - dTail)} L${f2(19 + dTip)} ${f2(5 - dTip)}`
          );
          headBL.setAttribute("d", `M${f2(5 - dTip)} ${f2(14 + dTip)} v5 h5`);
          headTR.setAttribute("d", `M${f2(14 + dTip)} ${f2(5 - dTip)} h5 v5`);
        },
      });
    },
  },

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

  // 163. paper-plane-filled (banks smoothly out along 45° nose while fresh copy glides in — L-50)
  "paper-plane-filled": departingPlaneStory({
    // Nose crease (10.914,13.086) -> (21.854,2.147) = exact 45° up-right; (24.5, -24.5) clears 24x24 clip cleanly
    dx: 24.5,
    dy: -24.5,
    bankDeg: -9,
    enterDeg: 6,
    means: "a filled paper plane: it banks out along its 45-degree nose as a fresh plane glides in",
    says: "The filled plane banks smoothly out top-right through the frame while a fresh copy glides in from lower-left and levels to rest.",
    whyRung: "Exact sibling of paper-plane: banks out cleanly through a clip while a fresh copy glides in with no blank gap (L-43, L-46, L-47, L-50).",
  }),
};
