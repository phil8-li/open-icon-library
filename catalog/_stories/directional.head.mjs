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
  addMask,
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

/** Progress 0 -> 1 of a part whose speed changes in a straight line between `[ms, speed]` points. Only the shape matters. */
function travel(points) {
  const sums = [0];
  for (let i = 1; i < points.length; i++) {
    const [[t0, v0], [t1, v1]] = [points[i - 1], points[i]];
    sums.push(sums[i - 1] + ((v0 + v1) / 2) * (t1 - t0));
  }
  const total = sums[sums.length - 1];
  return (ms) => {
    if (ms <= points[0][0]) return 0;
    for (let i = 1; i < points.length; i++) {
      const [[t0, v0], [t1, v1]] = [points[i - 1], points[i]];
      if (ms < t1) return (sums[i - 1] + v0 * (ms - t0) + ((v1 - v0) * (ms - t0) ** 2) / (2 * (t1 - t0))) / total;
    }
    return 1;
  };
}

/**
 * Shared builder for departing paper planes (L-50): depart and replace.
 * The plane gathers speed along its nose and leaves through a 24x24 clip. The next plane waits just behind it, hidden
 * by a flat mask in the shape of the leaving plane plus a halo, and glides into place after it is uncovered.
 *
 * Why not two planes that cross the frame: a 2u outline that moves more than 2u in 10 ms shares no pixel with its last
 * position, and two of them gave a 57% change in 10 ms. One flight and one uncovering stay at 28%. The flight is slow
 * while the whole outline is in the frame and fast when the clip has taken most of it, so each frame changes by about
 * the same amount. It starts at its low speed, not from 0: a ramp costs time that the rest of the flight must win back.
 */
function departingPlaneStory({ dx, dy, bankDeg = -4.3, means, says, whyRung, duration = 640 }) {
  const HALO = 2.8; // more than BEHIND, so the next plane is hidden in frame 0
  const BEHIND = 1.6;
  const EXIT = 300;
  const GONE = 290; // the leaving plane is out of the frame
  const leave = travel([[0, 0.35], [40, 0.34], [110, 0.38], [190, 0.68], [250, 0.9], [280, 3.07], [EXIT, 3.36]]);
  // The cover follows on a slower clock while the plane is in the frame, then runs ahead to show the nose of the next one.
  const coverClock = keys([[0, 0], [GONE, 209], [360, EXIT]], "linear");
  const glide = keys([[GONE, 0], [560, 1]], "inOut");
  const heading = Math.hypot(dx, dy);
  const [ux, uy] = [dx / heading, dy / heading];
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
      const { id: maskId, mask } = addMask(svg);
      const kids = [...svg.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      const clipWrap = addExtra(svg, "g", { "clip-path": `url(#${clipId})` });
      const mover = (parent, attrs) => {
        const g = addExtra(parent, "g", attrs);
        g.style.transformBox = "view-box";
        g.style.transformOrigin = "12px 12px";
        return g;
      };
      const planeOut = mover(clipWrap);
      const planeIn = mover(clipWrap, { mask: `url(#${maskId})` });
      const cover = mover(mask);
      for (const k of kids) {
        const next = k.cloneNode(true);
        next.dataset.fxExtra = "true";
        planeIn.appendChild(next);
        const shade = k.cloneNode(true);
        for (const [name, value] of [["fill", "black"], ["stroke", "black"], ["stroke-width", 2 + 2 * HALO], ["stroke-linejoin", "round"]]) shade.setAttribute(name, value);
        cover.appendChild(shade);
        planeOut.appendChild(k);
      }
      planeIn.style.opacity = "1";

      const place = (el, x, y, deg) => {
        el.style.transform = `translate(${f2(x)}px, ${f2(y)}px) rotate(${f2(deg)}deg)`;
      };
      ctx.morph({
        duration,
        onUpdate(_u, ms) {
          const k = leave(ms);
          place(planeOut, dx * k, dy * k, bankDeg * EASES.inOut(k));
          planeOut.style.opacity = ms < EXIT ? "1" : "0";

          const back = BEHIND * (1 - glide(ms));
          const [x, y] = [-ux * back || 0, -uy * back || 0];
          place(planeIn, x, y, 0);
          // The mask moves with the plane that it hides. Subtract that glide, so the cover stays on the flight path.
          const c = leave(coverClock(ms));
          place(cover, dx * c - x, dy * c - y, bankDeg * EASES.inOut(c));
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
