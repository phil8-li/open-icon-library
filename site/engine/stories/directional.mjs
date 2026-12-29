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
    // Crease (6.9,13) -> (15.8,8) points -29.3°, and so does the round nose; (24.5, -13.9) = -29.6° clears the 24x24 clip
    dx: 24.5,
    dy: -13.9,
    bankDeg: -9,
    enterDeg: 6,
    means: "a paper plane: it banks out along its nose as a fresh plane glides in",
    says: "The plane banks smoothly out top-right through the frame while a fresh copy slides in from the left edge and levels to rest.",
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

  // 163. paper-plane-filled (banks smoothly out along its 30° nose while fresh copy glides in — L-50)
  "paper-plane-filled": departingPlaneStory({
    // Open crease (6.813,13.334) -> (15.980,8.135) points -29.6°, and so does the round nose; same exit as the outline
    dx: 24.5,
    dy: -13.9,
    bankDeg: -9,
    enterDeg: 6,
    means: "a filled paper plane: it banks out along its nose as a fresh plane glides in",
    says: "The filled plane banks smoothly out top-right through the frame while a fresh copy slides in from the left edge and levels to rest.",
    whyRung: "Exact sibling of paper-plane: banks out cleanly through a clip while a fresh copy glides in with no blank gap (L-43, L-46, L-47, L-50).",
  }),
};
