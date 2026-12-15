/**
 * Shared class builders for Open Icon Library stories — one class shares a dose and a feel (L-47).
 * Every builder obeys the icon-animation skill rules:
 * - Zero stroke scaling
 * - Exact rest frame
 * - Damped physical springs from physics.mjs
 * - Reach within 15% of the 24x24 box (<= 3.6 units) unless leaves: true
 */

import {
  EASES,
  SPRINGS,
  breathe,
  calmTurn,
  go,
  keys,
  lunge,
  orbit,
  settle,
  swing,
} from "./physics.mjs";
import {
  addClipPath,
  addClipRect,
  addExtra,
  addMask,
  explodePath,
  shapeContainer,
  wrapPart,
  wrapWhole,
} from "./svg-parts.mjs";

export const RUNG_META = {
  1: {
    id: 1,
    key: "act",
    title: "1 · Act with what is there",
    subtitle: "The object or its own parts move as the real thing moves.",
  },
  2: {
    id: 2,
    key: "marks",
    title: "2 · Add marks",
    subtitle: "Marks in the icon's own ink and pen join the act from their source.",
  },
  3: {
    id: 3,
    key: "draw",
    title: "3 · Draw",
    subtitle: "Strokes draw themselves when drawing is the act or last resort.",
  },
};

export const MOTION_CLASSES = [
  { id: "directional", title: "Directional & arrows" },
  { id: "rotational", title: "Turns & cycles" },
  { id: "containers", title: "Containers & panels" },
  { id: "mechanical", title: "Mechanical & springs" },
  { id: "signals", title: "Signals & marks" },
  { id: "gestures", title: "Gestures & expressions" },
  { id: "drawing", title: "Drawing & data" },
  { id: "tools", title: "Tools & media" },
];

/** Point-lane directional lunge (L-37, L-41, L-43, L-61): starts immediately in the meaning's direction, breathes at peak, springs home. */
export function directionalLunge({ dx = 0, dy = 0, origin = [12, 12], means, says, motionClass = "directional", duration = 740 }) {
  return {
    rung: 1,
    motionClass,
    means,
    says,
    whyRung: "Arrowhead points its own path; the glyph moves immediately in that direction, breathes briefly, and springs home.",
    holds: false,
    duration,
    animate(svg, ctx) {
      const part = wrapWhole(svg, origin);
      const tracks = {};
      if (dx) tracks.x = lunge(dx, { anticipate: 0, out: 170, hold: 140, ease: "out", spring: SPRINGS.home });
      if (dy) tracks.y = lunge(dy, { anticipate: 0, out: 170, hold: 140, ease: "out", spring: SPRINGS.home });
      ctx.track(part, tracks, duration);
    },
  };
}

/** Smooth calm rotation landing on exact rest (symmetry angle or 360°). */
export function calmSpin({ deg, duration = 840, origin = [12, 12], means, says, whyRung, motionClass = "rotational" }) {
  return {
    rung: 1,
    motionClass,
    means,
    says,
    whyRung: whyRung || "Rotation is the object's own act; turns cleanly onto rest.",
    holds: false,
    duration,
    animate(svg, ctx) {
      const part = wrapWhole(svg, origin);
      ctx.track(part, { rotate: calmTurn(deg, duration - 40, 0) }, duration);
    },
  };
}

/** Crisp 90° brisk spring turn for symmetric '+' or 4-fold crosses. */
export function briskQuarterTurn({ deg = 90, duration = 660, origin = [12, 12], means, says, selectElements }) {
  return {
    rung: 1,
    motionClass: "rotational",
    means,
    says,
    whyRung: "4-fold symmetric cross turns a quarter turn onto its exact resting silhouette.",
    holds: false,
    duration,
    animate(svg, ctx) {
      const target = selectElements ? selectElements(svg) : wrapWhole(svg, origin);
      const part = target && target.dataset?.fxPart ? target : wrapPart(target, origin);
      ctx.track(part, { rotate: settle(deg, { from: 0, spring: SPRINGS.brisk }) }, duration);
    },
  };
}

/** Alert exclamation ring-out inside a held outer frame (circle, shield, triangle). */
export function alertChime({ frameTag, origin = [12, 17], means, says }) {
  return {
    rung: 1,
    motionClass: "signals",
    means,
    says,
    whyRung: "The outer badge holds steady while the exclamation mark rings cleanly in place.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // First child is frame (circle / shield / triangle); remaining children are stem + dot
      const alertParts = kids.slice(1);
      const g = wrapPart(alertParts, origin);
      ctx.track(
        g,
        {
          rotate: swing({ peak: 13, period: 220, decay: 0.42, cycles: 2.5 }),
          y: keys([[0, 0], [80, -1.2], [220, 0]], "out"),
        },
        740
      );
    },
  };
}

/** Held frame with an inner checkmark drawn cleanly left-to-right (Rung 3). */
export function checkDrawInFrame({ checkIndex = 1, means, says, duration = 680 }) {
  return {
    rung: 3,
    motionClass: "drawing",
    means,
    says,
    whyRung: "Ticking a checkmark is a drawing act; the outer frame holds whole.",
    holds: false,
    duration,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const checkEl = c.children[checkIndex];
      ctx.draw(checkEl, { duration: duration - 20, mode: "retract-draw", ease: "draw" });
    },
  };
}

/** Held container whose inner X strokes cross sequentially (Clarity rule). */
export function crossXStrokes({ getStrokes, means, says, duration = 680 }) {
  return {
    rung: 3,
    motionClass: "drawing",
    means,
    says,
    whyRung: "Crossing an X is a two-stroke drawing act played at a pace a person can follow.",
    holds: false,
    duration,
    animate(svg, ctx) {
      const [s1, s2] = getStrokes(svg);
      ctx.draw(s1, { duration: 420, delay: 0, mode: "retract-draw", ease: "draw" });
      ctx.draw(s2, { duration: 420, delay: 170, mode: "retract-draw", ease: "draw" });
    },
  };
}

/** Continuous 360° loop trace for closed circuits (L-20, whole silhouette kept >= 75%). */
export function closedLoopTrace({ getPath, means, says, duration = 840 }) {
  return {
    rung: 3,
    motionClass: "drawing",
    means,
    says,
    whyRung: "A closed loop with no moving parts traces one full 360-degree circuit cleanly.",
    holds: false,
    duration,
    animate(svg, ctx) {
      const el = getPath(svg);
      ctx.draw(el, { duration, mode: "loop" });
    },
  };
}

/** Helper to interpolate numeric values cleanly. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Opens a closed folder path smoothly into the open-folder pocket silhouette (L-39, holds: true). */
export function openFolderStory({ means, says }) {
  return {
    rung: 1,
    motionClass: "containers",
    means,
    says,
    whyRung: "A folder contains things; its front pocket opens forward and stays open while hovered.",
    holds: true,
    duration: 320,
    animate(svg, ctx) {
      const origPath = svg.querySelector("path");
      if (!origPath) return;
      origPath.style.opacity = "0";

      // Back folder body & tab (continuous left wall down to bottom-left, no floating gap)
      addExtra(svg, "path", {
        d: "M2 19 V6 a2 2 0 0 1 2-2 H7.5 c.7 0 1.1.2 1.5.8 L11 7 H20 a2 2 0 0 1 2 2 V11",
        fill: "none",
        stroke: "currentColor",
      });

      // Morphing front pocket (opens cleanly down to y=10.8 leaving crisp breathing room under y=7 back tab)
      const pocket = addExtra(svg, "path", {
        d: "M2 10 H22 V19 A2 2 0 0 1 20 21 H4 A2 2 0 0 1 2 19 Z",
        fill: "var(--surface-tonal, #faf9f9)",
        stroke: "currentColor",
      });

      ctx.morph({
        duration: 320,
        onUpdate(u) {
          const k = EASES.out(u);
          const lx = lerp(2, 5.2, k);
          const ly = lerp(19, 14.4, k);
          const tlx = lerp(2, 6.8, k);
          const tly = lerp(7.4, 11.4, k);
          const topY = lerp(7.0, 10.6, k);
          const tStart = lerp(4, 8.6, k);
          const rTopX = lerp(22, 21.8, k);
          const rTopY = lerp(9.0, 12.6, k);
          const rBotX = lerp(22, 20.3, k);
          const rBotY = lerp(19, 19.2, k);
          const bRight = lerp(20, 18.4, k);
          pocket.setAttribute(
            "d",
            `M2 19 L${lx.toFixed(2)} ${ly.toFixed(2)} L${tlx.toFixed(2)} ${tly.toFixed(2)} Q${(tStart - 0.8).toFixed(2)} ${topY.toFixed(2)} ${tStart.toFixed(2)} ${topY.toFixed(2)} H20 A2 2 0 0 1 ${rTopX.toFixed(2)} ${rTopY.toFixed(2)} L${rBotX.toFixed(2)} ${rBotY.toFixed(2)} A2 2 0 0 1 ${bRight.toFixed(2)} 21 H4 A2 2 0 0 1 2 19 Z`
          );
          pocket.style.opacity = u < 0.08 ? String((u / 0.08).toFixed(2)) : "1";
        },
      });
    },
  };
}

export {
  EASES,
  SPRINGS,
  addClipPath,
  addClipRect,
  addExtra,
  addMask,
  breathe,
  calmTurn,
  explodePath,
  go,
  keys,
  lunge,
  orbit,
  settle,
  shapeContainer,
  swing,
  wrapPart,
  wrapWhole,
};
