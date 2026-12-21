/**
 * Shared class builders for Open Icon Library stories — one class shares a dose and a feel.
 * Every builder obeys skills/open-icon-animation/SKILL.md:
 * - Zero stroke scaling
 * - Pure flat currentColor ink & geometric <mask> occlusion (zero background-paint patches)
 * - Exact rest frame restoration
 * - Material-differentiated physical springs from physics.mjs
 * - Swept ink bounds stay cleanly inside the icon viewBox unless explicitly clipped
 */

import {
  EASES,
  MOTION,
  SPRINGS,
  arcLunge,
  breathe,
  calmTurn,
  clamp01,
  follow,
  go,
  hinge,
  impulse,
  keys,
  lunge,
  orbit,
  physicalSpring,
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

const SVG_NS = "http://www.w3.org/2000/svg";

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
    subtitle: "Strokes draw themselves when drawing is the act or clearest semantic option.",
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

/** Point-lane directional lunge: starts immediately in the meaning's direction, breathes at peak, springs home. */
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
      if (dx) tracks.x = lunge(dx, { anticipate: 0, out: 170, hold: 140, ease: "out", spring: MOTION.quiet });
      if (dy) tracks.y = lunge(dy, { anticipate: 0, out: 170, hold: 140, ease: "out", spring: MOTION.quiet });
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

/** Held container whose inner X strokes cross sequentially. */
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

/** Continuous 360° loop trace for closed circuits (whole silhouette kept >= 78%). */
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

/**
 * Pure-flat, surface-independent `<mask>`-occluded folder pocket opener (fixes P2.6).
 * Preserves full transparency on any light, dark, or colored background with zero fill patches.
 */
export function openFolderStory({ means, says }) {
  return {
    rung: 1,
    motionClass: "containers",
    means,
    says,
    whyRung: "A folder contains things; its front pocket opens forward over a flat geometric mask and stays open while hovered.",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const origPath = svg.querySelector("path");
      if (!origPath) return;

      const { id: maskId, mask } = addMask(svg, { x: -2, y: -2, width: 28, height: 28 });
      const backGroup = document.createElementNS(SVG_NS, "g");
      backGroup.dataset.fxPart = "true";
      backGroup.setAttribute("mask", `url(#${maskId})`);
      origPath.parentNode.insertBefore(backGroup, origPath);
      backGroup.appendChild(origPath);

      const occluder = addExtra(mask, "path", {
        d: "M2 19 L2 7.4 H24 V24 H2 Z",
        fill: "black",
        stroke: "black",
        "stroke-width": "2.4",
        opacity: "0",
      });

      const pocket = addExtra(svg, "path", {
        d: "M2 19 V9 A2 2 0 0 1 4 7 H20 A2 2 0 0 1 22 9 V19 A2 2 0 0 1 20 21 H4 A2 2 0 0 1 2 19 Z",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });

      const easeOpen = settle(1, { from: 0, spring: MOTION.lid, within: 340 });

      ctx.morph({
        duration: 340,
        onUpdate(u, ms) {
          const k = Math.max(0, easeOpen(ms));
          const lx = lerp(2, 5.2, k);
          const ly = lerp(19, 14.2, k);
          const tlx = lerp(2.2, 6.8, k);
          const tly = lerp(8.0, 11.4, k);
          const topY = lerp(7.2, 10.6, k);
          const tStart = lerp(4.2, 8.6, k);
          const rTopX = lerp(22, 21.8, k);
          const rTopY = lerp(9.0, 12.6, k);
          const rBotX = lerp(22, 20.3, k);
          const rBotY = lerp(19, 19.2, k);
          const bRight = lerp(20, 18.4, k);

          const topEdge = `M2 19 L${lx.toFixed(2)} ${ly.toFixed(2)} L${tlx.toFixed(2)} ${tly.toFixed(2)} Q${(tStart - 0.8).toFixed(2)} ${topY.toFixed(2)} ${tStart.toFixed(2)} ${topY.toFixed(2)} H20`;
          pocket.setAttribute(
            "d",
            `${topEdge} A2 2 0 0 1 ${rTopX.toFixed(2)} ${rTopY.toFixed(2)} L${rBotX.toFixed(2)} ${rBotY.toFixed(2)} A2 2 0 0 1 ${bRight.toFixed(2)} 21 H4 A2 2 0 0 1 2 19 Z`
          );
          occluder.setAttribute("d", `${topEdge} H24 V24 H2 Z`);
          const vis = u < 0.08 ? clamp01(u / 0.08) : 1;
          pocket.style.opacity = vis.toFixed(3);
          occluder.style.opacity = vis.toFixed(3);
        },
      });
    },
  };
}

/**
 * Outline → solid state transition (the Instagram-direction "active" voice: heart liked, home tab
 * active, bookmark saved). A full-ink solid copy of the glyph's OWN geometry is revealed behind the
 * untouched outline by a flat geometric mask, so the stroke never changes weight and the story keeps
 * working when the glyph is redrawn.
 *
 * - `reveal: "bloom"`: a disc grows from `origin` (emotion from the core: heart)
 * - `reveal: "rise"`:  the fill rises from the floor (`edge` = bottom y)
 * - `reveal: "drop"`:  the fill drops from the top (`edge` = top y)
 * - `fillRule: "evenodd"` keeps counters drawn as inner subpaths open (the home door).
 */
export function solidFillStory({
  means,
  says,
  whyRung,
  motionClass = "gestures",
  reveal = "bloom",
  origin = [12, 12],
  edge = null,
  reach = 13,
  fillRule = "nonzero",
  duration = 360,
  arrive = 300,
  spring = MOTION.paper,
  select = null,
}) {
  return {
    rung: 2,
    motionClass,
    means,
    says,
    whyRung:
      whyRung ||
      "The state change is the story: a full-ink solid copy of the glyph's own geometry is revealed behind the unchanged outline by a flat mask (zero stroke change, zero tonal fill).",
    holds: true,
    duration,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const shapes = select ? select(svg) : [...c.children].filter((el) => el.matches("path,circle,ellipse,rect,polygon,polyline"));
      if (!shapes.length) return;
      // Bounding box of the glyph in its own (possibly wrapped) coordinates.
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const s of shapes) {
        const b = s.getBBox();
        x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y);
        x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
      }
      // maskUnits=userSpaceOnUse resolve in the referencing element's space (inside any wrapper <g>)
      const { id: maskId, mask } = addMask(svg, { x: x0 - 2, y: y0 - 2, width: x1 - x0 + 4, height: y1 - y0 + 4, baseFill: "black" });
      const solid = document.createElementNS(SVG_NS, "g");
      solid.dataset.fxExtra = "true";
      solid.setAttribute("mask", `url(#${maskId})`);
      solid.setAttribute("fill", "currentColor");
      solid.setAttribute("stroke", "none");
      solid.setAttribute("fill-rule", fillRule);
      // A single compound path keeps evenodd counters (all subpaths in one fill).
      const d = shapes.filter((s) => s.tagName.toLowerCase() === "path").map((s) => s.getAttribute("d")).join(" ");
      if (d) {
        const p = document.createElementNS(SVG_NS, "path");
        p.setAttribute("d", d);
        solid.appendChild(p);
      }
      for (const s of shapes) {
        if (s.tagName.toLowerCase() === "path") continue;
        const copy = s.cloneNode(false);
        copy.removeAttribute("stroke");
        copy.setAttribute("fill", "currentColor");
        solid.appendChild(copy);
      }
      c.insertBefore(solid, shapes[0]);

      let revealEl;
      if (reveal === "bloom") {
        revealEl = addExtra(mask, "circle", { cx: origin[0], cy: origin[1], r: 0, fill: "white" });
      } else {
        revealEl = addExtra(mask, "rect", { x: x0 - 2, y: y1 + 2, width: x1 - x0 + 4, height: 0, fill: "white" });
      }
      const top = edge ?? (reveal === "drop" ? y0 - 1.5 : y1 + 1.5);
      const span = y1 - y0 + 3;
      const k = settle(1, { from: 0, spring, within: arrive });
      ctx.morph({
        duration,
        onUpdate(_u, ms) {
          const v = Math.max(0, k(ms));
          if (reveal === "bloom") {
            revealEl.setAttribute("r", (reach * v).toFixed(3));
          } else if (reveal === "rise") {
            const h = span * Math.min(1.08, v);
            revealEl.setAttribute("y", (top - h).toFixed(3));
            revealEl.setAttribute("height", h.toFixed(3));
          } else {
            revealEl.setAttribute("y", top.toFixed(3));
            revealEl.setAttribute("height", (span * Math.min(1.08, v)).toFixed(3));
          }
        },
      });
    },
  };
}

export {
  EASES,
  MOTION,
  SPRINGS,
  addClipPath,
  addClipRect,
  addExtra,
  addMask,
  arcLunge,
  breathe,
  calmTurn,
  clamp01,
  explodePath,
  follow,
  go,
  hinge,
  impulse,
  keys,
  lunge,
  orbit,
  physicalSpring,
  settle,
  shapeContainer,
  swing,
  wrapPart,
  wrapWhole,
};
