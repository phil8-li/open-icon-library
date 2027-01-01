/** Open Icon Library stories — category: mechanical (23 icons). */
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

export const STORIES = {
  ...{
  // 10. blocks (odd '+' piece flicks 90° and knocks its three neighbor squares on damped springs, L-15)
  blocks: {
    rung: 1,
    motionClass: "mechanical",
    means: "building blocks: the odd cross snaps in and knocks its neighbors",
    says: "The top-right cross flicks a quarter turn and bumps the adjacent and far squares on coupled damped springs.",
    whyRung: "Physical parts interact via coupled impulse springs without freezing mid-rebound (L-15).",
    holds: false,
    duration: 880,
    animate(svg, ctx) {
      const rects = [...svg.querySelectorAll("rect")];
      const plus = svg.querySelector("path");
      const topLeft = wrapPart(rects[0], [6, 6]);
      const botLeft = wrapPart(rects[1], [6, 18]);
      const botRight = wrapPart(rects[2], [18, 18]);
      const cross = wrapPart(plus, [18, 6]);

      ctx.track(cross, { rotate: settle(90, { from: 0, v0: 360, spring: SPRINGS.brisk }) }, 880);
      ctx.track(
        topLeft,
        {
          x: lunge(-1.15, { at: 55, anticipate: 0, out: 85, hold: 25, spring: SPRINGS.brisk }),
          rotate: swing({ peak: -6.5, period: 260, decay: 0.42, cycles: 1.5, at: 55 }),
        },
        880
      );
      ctx.track(
        botRight,
        {
          y: lunge(1.15, { at: 65, anticipate: 0, out: 85, hold: 25, spring: SPRINGS.brisk }),
          rotate: swing({ peak: -6.5, period: 260, decay: 0.42, cycles: 1.5, at: 65 }),
        },
        880
      );
      ctx.track(
        botLeft,
        {
          x: lunge(-0.65, { at: 130, anticipate: 0, out: 90, hold: 20, spring: SPRINGS.soft }),
          y: lunge(0.65, { at: 130, anticipate: 0, out: 90, hold: 20, spring: SPRINGS.soft }),
          rotate: swing({ peak: 4, period: 280, decay: 0.42, cycles: 1.5, at: 130 }),
        },
        880
      );
    },
  },
  },

  ...{
  // 16. bug (alternating diagonal tripod gait on sealed hip joints coupled with subtle forward scurry — L-25, L-52)
  bug: {
    rung: 1,
    motionClass: "mechanical",
    means: "a bug: its legs scuttle forward and antennae feel ahead",
    says: "The shell scurries subtly forward while all four legs row on sealed hip joints in an alternating gait and antennae twitch.",
    whyRung: "Limbs pivot on hip joints nested inside the scuttling body so joints stay sealed throughout (L-25).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const rect = svg.querySelector("rect");
      const path = svg.querySelector("path");
      const parts = explodePath(path);
      // [0] antL, [1] antR, [2] legTL, [3] legTR, [4] legBL, [5] legBR, [6] spine
      const [antL, antR, legTL, legTR, legBL, legBR] = parts;
      const body = wrapPart([rect, ...parts], [12, 13.5]);

      ctx.track(
        body,
        {
          y: lunge(-1.5, { anticipate: 0, out: 210, hold: 120, ease: "out", spring: SPRINGS.home }),
          rotate: swing({ peak: 3, period: 260, decay: 0.48, cycles: 2 }),
        },
        800
      );
      ctx.track(wrapPart(antL, [9, 6]), { rotate: swing({ peak: -16, period: 250, decay: 0.45, cycles: 2 }) }, 800);
      ctx.track(wrapPart(antR, [15, 6]), { rotate: swing({ peak: 16, period: 250, decay: 0.45, cycles: 2, at: 40 }) }, 800);
      // Alternating diagonal gait: TL + BR reach forward first, TR + BL follow 65ms later
      ctx.track(wrapPart(legTL, [7, 10]), { rotate: swing({ peak: 20, period: 240, decay: 0.48, cycles: 2.5, at: 0 }) }, 800);
      ctx.track(wrapPart(legBR, [17, 17]), { rotate: swing({ peak: -20, period: 240, decay: 0.48, cycles: 2.5, at: 0 }) }, 800);
      ctx.track(wrapPart(legTR, [17, 10]), { rotate: swing({ peak: -20, period: 240, decay: 0.48, cycles: 2.5, at: 65 }) }, 800);
      ctx.track(wrapPart(legBL, [7, 17]), { rotate: swing({ peak: 20, period: 240, decay: 0.48, cycles: 2.5, at: 65 }) }, 800);
    },
  },
  },

  ...{
  // 33. code-2 (angle brackets open outward immediately; slash straightens subtly in the opened space)
  "code-2": {
    rung: 1,
    motionClass: "mechanical",
    means: "code brackets: opening tags frame the slash",
    says: "The left and right brackets open outward immediately and breathe open while the center slash straightens cleanly.",
    whyRung: "Angle brackets move in the direction they point with coupled slash response and calm apex breath (L-41, L-43, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const rightBracket = wrapPart(c.children[0], [19, 12]);
      const leftBracket = wrapPart(c.children[1], [5, 12]);
      const slash = wrapPart(c.children[2], [12, 12]);
      // Brackets span x2..22 (ink 1..23): 0.9u outward keeps them inside the viewBox
      ctx.track(rightBracket, { x: lunge(0.9, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, 740);
      ctx.track(leftBracket, { x: lunge(-0.9, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, 740);
      ctx.track(slash, { rotate: breathe(-8, { at: 35, out: 170, hold: 130, back: 250 }) }, 740);
    },
  },
  },

  ...{
  // 48. file-code-2 (file holds; < and > brackets open cleanly with apex breath)
  "file-code-2": {
    rung: 1,
    motionClass: "mechanical",
    means: "a code file: brackets open beside the page",
    says: "The document holds while the left and right code brackets expand outward, breathe open, and spring back.",
    whyRung: "Matches code-2 sibling class with zero wrong-way anticipation (L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      animateFileCodeBrackets(svg, ctx);
    },
  },
  },

  ...{
  // 57. gauge (acceleration-driven tachometer sweep to redline, crisp brief hold, tightly damped detent return)
  gauge: {
    rung: 1,
    motionClass: "mechanical",
    means: "a gauge dial: its needle accelerates up to redline and settles",
    says: "The dial and hub hold steady while the needle revs up with real rotational torque, pauses briefly at redline, and seats cleanly home.",
    whyRung: "Pivoting the needle clockwise about the exact hub center with torque acceleration and crisp detent damping acts out a real tachometer.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const needle = wrapPart(c.children[2], [12, 12]);
      const revEase = (u) => 0.35 * u * u + 0.65 * EASES.inOut(u);
      ctx.track(
        needle,
        {
          rotate: lunge(58, { anticipate: 0, out: 230, hold: 90, ease: revEase, spring: MOTION.detent }),
        },
        760
      );
    },
  },
  },

  ...{
  // 75. link-2 (two chain loops clasp inward onto the held coupling bar — true opposite of unplug!)
  "link-2": {
    rung: 1,
    motionClass: "mechanical",
    means: "chain links: two loops clasp onto the coupling bar",
    says: "The center bar holds steady while the two loops draw inward along their shared axis to latch tight, breathe briefly, and settle back.",
    whyRung: "Drawing loops inward acts out linking rather than separating, opposite to unplug (L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      animateLinkCoupling(svg, ctx);
    },
  },
  },

  ...{
  // 92. overview-grid (4 tiles fan outward in reading order, share a unison open breath, and settle cleanly)
  "overview-grid": {
    rung: 1,
    motionClass: "mechanical",
    means: "an overview grid: four workspace tiles fan out to reveal the whole board",
    says: "The four tiles fan outward in reading order, hold the expanded overview together briefly, and glide cleanly back.",
    whyRung: "Choreographed stagger with a shared unison hold makes all four tiles read as one live overview grid (L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const rects = [...svg.querySelectorAll("rect")];
      // Staggered arrival (0, 40, 80, 120ms) with matched hold durations so all 4 share a 100ms unison apex beat
      const specs = [
        // tiles sit 1u from the edges (ink at 1..23): fan out 0.9u so ink stays inside the viewBox
        [-0.9, -0.9, [6, 6], 0, 220],
        [0.9, -0.9, [18, 6], 40, 180],
        [-0.9, 0.9, [6, 18], 80, 140],
        [0.9, 0.9, [18, 18], 120, 100],
      ];
      rects.forEach((r, idx) => {
        const [dx, dy, orig, at, hold] = specs[idx];
        const g = wrapPart(r, orig);
        ctx.track(
          g,
          {
            x: lunge(dx, { at, anticipate: 0, out: 150, hold, ease: "out", spring: SPRINGS.home }),
            y: lunge(dy, { at, anticipate: 0, out: 150, hold, ease: "out", spring: SPRINGS.home }),
          },
          820
        );
      });
    },
  },
  },

  ...{
  // 104-106. Pin family (pin & pin-filled press left into the surface with a flat pin-shadow tick; pin-off pulls right!)
  pin: {
    rung: 2,
    motionClass: "mechanical",
    means: "a thumbtack: it presses firmly into a surface to pin",
    says: "The thumbtack drives left as its needle sinks into the surface, raising a flat vertical pin-shadow tick that holds while hovered.",
    whyRung: "Shortening the needle into x=2.5 with a flat surface tick shows pinning at constant stroke weight and holds while hovered (L-14, L-33, L-59).",
    holds: true,
    duration: 360,
    animate(svg, ctx) {
      animatePinPress(svg, ctx);
    },
  },
  },

  ...{
  "pin-filled": {
    rung: 2,
    motionClass: "mechanical",
    means: "a pinned thumbtack: firmly pressed into the surface",
    says: "The filled thumbtack drives left into the surface with the same sinking needle and flat pin-shadow tick, holding while hovered.",
    whyRung: "Matches outline pin sibling choreography with explicit flat ink tick (L-47, L-48).",
    holds: true,
    duration: 360,
    animate(svg, ctx) {
      animatePinPress(svg, ctx);
    },
  },
  },

  ...{
  "pin-off": {
    rung: 1,
    motionClass: "mechanical",
    means: "an unpin tack: the pin pulls straight out",
    says: "The slash holds steady while the thumbtack pulls firmly right—opposite of pinning—breathes briefly, and returns.",
    whyRung: "Pulling right with zero wrong-way wind-up makes unpinning the unmistakable opposite of pin (L-43, L-47).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const pinBody = wrapPart([paths[0], paths[1]], [12, 12]);
      // the tack's head reaches x21.5 (ink 22.5): a 1.4u pull keeps it inside the viewBox
      ctx.track(pinBody, { x: lunge(1.4, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, 740);
    },
  },
  },

  ...{
  // 110. power (center stem presses flush into the ring's mouth, triggering a coupled detent click on the housing)
  power: {
    rung: 1,
    motionClass: "mechanical",
    means: "a power switch: the stem seats flush into the collar with a detent click",
    says: "The center stem presses downward until flush with the ring mouth, nudging the housing in a coupled detent click before springing back.",
    whyRung: "Seating the stem flush with the open collar and coupling a subtle housing detent acts out a tactile power switch (L-52, L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const [stem, ring] = explodePath(svg.querySelector("path"));
      const stemG = wrapPart(stem, [12, 6.5]);
      const ringG = wrapPart(ring, [12, 12]);
      // Stem top moves from y=2 to y=4.8, seating flush with the ring's y=5 mouth
      ctx.track(stemG, { y: lunge(2.8, { anticipate: 0, out: 150, hold: 150, ease: "out", spring: SPRINGS.firm }) }, 780);
      // Coupled mechanical detent click on the housing as the stem seats
      ctx.track(ringG, { y: lunge(0.85, { at: 95, anticipate: 0, out: 100, hold: 110, ease: "out", spring: SPRINGS.brisk }) }, 780);
    },
  },
  },

  ...{
  // 118. save (top metal shutter slides cleanly LEFT inside the disk casing—never poking the chamfer—and clicks shut)
  save: {
    rung: 1,
    motionClass: "mechanical",
    means: "a save disk: its top metal shutter slides open and snaps shut",
    says: "The disk casing holds steady while the top metal shutter slides cleanly left inside the recess, breathes open, and clicks firmly shut.",
    whyRung: "Sliding left keeps the shutter flush inside the top contour without crossing the top-right chamfer (L-59, L-61).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const [shutter] = explodePath(paths[1]);
      const g = wrapPart(shutter, [12, 5.5]);
      ctx.track(g, { x: lunge(-2.0, { anticipate: 0, out: 170, hold: 160, ease: "out", spring: SPRINGS.firm }) }, 760);
    },
  },
  },

  ...{
  // 125. sliders (staggered smooth glide with shared apex breath and pop-free dynamic track trimming)
  sliders: {
    rung: 1,
    motionClass: "mechanical",
    means: "two sliders: knobs glide smoothly along their tracks to tune",
    says: "The top knob glides right and the bottom knob glides left with a slight stagger, sharing a calm apex breath before returning.",
    whyRung: "Dynamic track trimming keeps hollow knobs clean with zero pop at endpoints and calm apex Ma (L-33, L-43, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const circles = [...svg.querySelectorAll("circle")];
      const botTrack = paths[0]; // M14 17H5  (knob at 17, r=3)
      const topTrack = paths[1]; // M19 7h-9  (knob at 7, r=3)
      const botKnob = circles[0];
      const topKnob = circles[1];
      const topSlide = lunge(6.0, { at: 0, anticipate: 0, out: 210, hold: 185, ease: "out", spring: SPRINGS.home });
      const botSlide = lunge(6.0, { at: 45, anticipate: 0, out: 210, hold: 140, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 840,
        onUpdate(_, ms) {
          const topCx = 7 + topSlide(ms);
          const botCx = 17 - botSlide(ms);
          topKnob.setAttribute("cx", topCx.toFixed(2));
          botKnob.setAttribute("cx", botCx.toFixed(2));
          // Thresholds 8.0 and 16.0 emerge seamlessly from inside each knob's 2px stroke wall (zero dot pop)
          topTrack.setAttribute("d", `M19 7H${(topCx + 3).toFixed(2)}${topCx >= 8.0 ? ` M5 7H${(topCx - 3).toFixed(2)}` : ""}`);
          botTrack.setAttribute("d", `M5 17H${(botCx - 3).toFixed(2)}${botCx <= 16.0 ? ` M19 17H${(botCx + 3).toFixed(2)}` : ""}`);
        },
      });
    },
  },
  },

  ...{
  // 126. sliders-horizontal (staggered smooth glide with shared apex breath and split-track masking)
  "sliders-horizontal": {
    rung: 1,
    motionClass: "mechanical",
    means: "horizontal sliders: knobs slide to tune settings",
    says: "The top knob glides right and the bottom knob glides left with a slight stagger, sharing a calm apex breath before returning.",
    whyRung: "Matches sliders sibling class with zero wrong-way anticipation and shared apex Ma (L-43, L-47, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const trackPath = svg.querySelector("path");
      const [topKnob, botKnob] = [...svg.querySelectorAll("circle")];
      const topSlide = lunge(4.5, { at: 0, anticipate: 0, out: 210, hold: 185, ease: "out", spring: SPRINGS.home });
      const botSlide = lunge(5.4, { at: 45, anticipate: 0, out: 210, hold: 140, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 840,
        onUpdate(_, ms) {
          const topCx = 11 + topSlide(ms);
          const botCx = 16 - botSlide(ms);
          topKnob.setAttribute("cx", topCx.toFixed(2));
          botKnob.setAttribute("cx", botCx.toFixed(2));
          trackPath.setAttribute(
            "d",
            `M2 7H${(topCx - 3).toFixed(2)} M${(topCx + 3).toFixed(2)} 7H22 M2 17H${(botCx - 3).toFixed(2)} M${(botCx + 3).toFixed(2)} 17H22`
          );
        },
      });
    },
  },
  },

  ...{
  // 139. target (4 crosshair ticks cinch inward and lock a crisp flat bullseye dot at dead center; holds while hovered)
  target: {
    rung: 2,
    motionClass: "mechanical",
    means: "a reticle target: four crosshairs cinch inward to lock on center",
    says: "The outer ring holds while all four crosshair ticks drive inward and lock a flat bullseye dot at dead center while hovered.",
    whyRung: "Inward crosshairs plus a crisp flat center lock dot convey target acquisition cleanly and hold on hover (L-14, L-43, L-59).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      // [1] right, [2] left, [3] top, [4] bottom
      const ticks = [
        [c.children[1], -2.4, 0, [20, 12]],
        [c.children[2], 2.4, 0, [4, 12]],
        [c.children[3], 0, 2.4, [12, 4]],
        [c.children[4], 0, -2.4, [12, 20]],
      ];
      for (const [el, dx, dy, orig] of ticks) {
        const g = wrapPart(el, orig);
        const tracks = {};
        if (dx) tracks.x = go(dx, { dur: 250, ease: "spring", spring: SPRINGS.firm });
        if (dy) tracks.y = go(dy, { dur: 250, ease: "spring", spring: SPRINGS.firm });
        ctx.track(g, tracks, 340);
      }

      const bullseye = addExtra(c, "circle", {
        cx: "12",
        cy: "12",
        r: "0",
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          const k = EASES.out(clamp01((ms - 75) / 165));
          if (k <= 0.01) {
            bullseye.style.opacity = "0";
            bullseye.setAttribute("r", "0");
          } else {
            bullseye.style.opacity = "1";
            bullseye.setAttribute("r", (1.25 * k).toFixed(2));
          }
        },
      });
    },
  },
  },

  ...{
  // 145. type-scale (true baseline-pinned vertex morph at constant 2px stroke weight — zero scale(), zero hop!)
  "type-scale": {
    rung: 1,
    motionClass: "mechanical",
    means: "a typographic scale: two letters step cleanly between display and body size on a shared baseline",
    says: "Both letter A's stay planted on the baseline as the large A steps down to body size and the small A rises to display size, breathing before returning.",
    whyRung: "Morphing the actual straight-line letter vertices on the shared baseline shows true typographic scaling at constant stroke weight (L-33, L-59, L-61, L-62).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const [bigLegs, bigBar, smallLegs, smallBar] = [...svg.querySelectorAll("path")];
      if (!smallBar) return;
      // Read every rest vertex from the glyph itself (apex, feet, crossbar) so t=0 and the end
      // are the static drawing exactly, whatever the current geometry is.
      const letter = (legs, bar) => {
        const L = legs.getBBox();
        const B = bar.getBBox();
        const cx = L.x + L.width / 2;
        const base = L.y + L.height;
        const h = L.height;
        const ratio = L.width / 2 / h;
        const barK = (B.y - L.y) / h;
        // crossbar ends sit just inside the legs; keep that inset so rest is exact
        return { cx, base, h, ratio, barK, inset: B.width / 2 / (ratio * h * barK) };
      };
      const big = letter(bigLegs, bigBar);
      const small = letter(smallLegs, smallBar);
      // Peak: the big A drops to ~68% height with the small A's proportions; the small A rises to
      // ~94% of display height with the big A's proportions (the two letters swap voices).
      const bigPeakH = big.h - 0.325 * big.h;
      const smallPeakH = small.h + 0.58 * small.h;
      const curve = breathe(1, { out: 200, hold: 160, back: 280, outEase: "out", backEase: "inOut" });
      const f = (n) => n.toFixed(3);
      const draw = (legs, bar, L, h, ratio, barK) => {
        const hw = ratio * h;
        const top = L.base - h;
        const by = top + barK * h;
        const bhw = hw * barK * L.inset;
        legs.setAttribute("d", `M${f(L.cx - hw)} ${f(L.base)}L${f(L.cx)} ${f(top)}L${f(L.cx + hw)} ${f(L.base)}`);
        bar.setAttribute("d", `M${f(L.cx - bhw)} ${f(by)}H${f(L.cx + bhw)}`);
      };

      ctx.morph({
        duration: 720,
        onUpdate(_, ms) {
          const t = curve(ms);
          draw(bigLegs, bigBar, big, lerp(big.h, bigPeakH, t), lerp(big.ratio, small.ratio, t), lerp(big.barK, small.barK, t));
          draw(smallLegs, smallBar, small, lerp(small.h, smallPeakH, t), lerp(small.ratio, big.ratio, t), lerp(small.barK, big.barK, t));
        },
      });
    },
  },
  },

  ...{
  // 147. unplug (plug and socket pop apart along the 45° diagonal with crisp pure-flat spark-gap ticks; holds while hovered)
  unplug: {
    rung: 2,
    motionClass: "mechanical",
    means: "an unplugged connector: plug and socket separate across a live spark gap",
    says: "Plug and socket pull crisply apart along the 45-degree diagonal as two flat spark ticks snap open in the air gap and hold while hovered.",
    whyRung: "Separating both halves and flashing pure-flat disconnect ticks from the exact seam makes unplugging unmistakable (L-09, L-14, L-47, L-59).",
    holds: true,
    duration: 360,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      // Snapshot live HTMLCollection BEFORE wrapPart mutates DOM order (fixes P1.3 dropped socket body!)
      const kids = [...c.children];
      // Lower-left plug: [1] cord, [2] body, [3,4] prongs
      const plug = wrapPart([kids[1], kids[2], kids[3], kids[4]], [8, 16]);
      // Upper-right socket: [0] cord, [5] body
      const socket = wrapPart([kids[0], kids[5]], [16, 8]);

      ctx.track(
        plug,
        {
          x: go(-1.0, { dur: 280, ease: "spring", spring: MOTION.detent }),
          y: go(1.0, { dur: 280, ease: "spring", spring: MOTION.detent }),
        },
        360
      );
      ctx.track(
        socket,
        {
          x: go(1.0, { dur: 280, ease: "spring", spring: MOTION.detent }),
          y: go(-1.0, { dur: 280, ease: "spring", spring: MOTION.detent }),
        },
        360
      );

      // Pure flat ink spark-gap ticks straddling the exact disconnect midpoint (13.25, 10.75)
      const sparkNW = addExtra(c, "path", {
        d: "M11.6 9.1L11.6 9.1",
        fill: "none",
        stroke: "currentColor",
        "stroke-linecap": "round",
        opacity: "0",
      });
      const sparkSE = addExtra(c, "path", {
        d: "M14.9 12.4L14.9 12.4",
        fill: "none",
        stroke: "currentColor",
        "stroke-linecap": "round",
        opacity: "0",
      });

      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = EASES.out(clamp01((ms - 75) / 185));
          if (k <= 0.01) {
            sparkNW.style.opacity = "0";
            sparkSE.style.opacity = "0";
            sparkNW.setAttribute("d", "M11.6 9.1L11.6 9.1");
            sparkSE.setAttribute("d", "M14.9 12.4L14.9 12.4");
          } else {
            sparkNW.style.opacity = "1";
            sparkSE.style.opacity = "1";
            sparkNW.setAttribute("d", `M11.6 9.1L${lerp(11.6, 9.7, k).toFixed(2)} ${lerp(9.1, 7.2, k).toFixed(2)}`);
            sparkSE.setAttribute("d", `M14.9 12.4L${lerp(14.9, 16.8, k).toFixed(2)} ${lerp(12.4, 14.3, k).toFixed(2)}`);
          }
        },
      });
    },
  },
  },

  ...{
  // 162. grip (6-dot drag handle pinches slightly inward to grip, lifts upward to reorder, and seats firmly back)
  grip: {
    rung: 1,
    motionClass: "mechanical",
    means: "a drag grip: six dots pinch slightly and lift to reorder",
    says: "The two dot columns pinch slightly inward to grip, lift smoothly upward as one handle, breathe lifted, and seat firmly back.",
    whyRung: "Pinching before lifting acts out grabbing and dragging a physical handle instead of a generic wave (L-59, L-61, L-62).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const dots = [...svg.querySelectorAll("circle")];
      const leftCol = wrapPart(dots.slice(0, 3), [9, 12]);
      const rightCol = wrapPart(dots.slice(3, 6), [15, 12]);
      ctx.track(
        leftCol,
        {
          x: lunge(0.7, { at: 0, anticipate: 0, out: 130, hold: 200, ease: "out", spring: SPRINGS.home }),
          y: lunge(-2.4, { at: 30, anticipate: 0, out: 160, hold: 155, ease: "out", spring: SPRINGS.firm }),
        },
        780
      );
      ctx.track(
        rightCol,
        {
          x: lunge(-0.7, { at: 0, anticipate: 0, out: 130, hold: 200, ease: "out", spring: SPRINGS.home }),
          y: lunge(-2.4, { at: 30, anticipate: 0, out: 160, hold: 155, ease: "out", spring: SPRINGS.firm }),
        },
        780
      );
    },
  },
  },

  ...{
  // 167. source-diff (sibling of file-code-2 — direct local helper, zero circular import)
  "source-diff": {
    rung: 1,
    motionClass: "mechanical",
    means: "a code diff source: brackets open beside the page",
    says: "The document holds while the left and right code brackets expand outward, breathe open, and spring back.",
    whyRung: "Matches file-code-2 and code-2 sibling class with zero wrong-way anticipation (L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      animateFileCodeBrackets(svg, ctx);
    },
  },
  },

  ...{
  // 169. source-link (sibling of link-2 — direct local helper, zero circular import)
  "source-link": {
    rung: 1,
    motionClass: "mechanical",
    means: "a linked source: two chain loops clasp onto the coupling bar",
    says: "The center bar holds steady while the two loops draw inward along their shared axis to latch tight, breathe briefly, and settle back.",
    whyRung: "Matches link-2 sibling class directly with inward coupling motion (L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      animateLinkCoupling(svg, ctx);
    },
  },
  },

  ...{
  // bold: a second strike of the same letter slides out from under the first, as a typewriter makes bold type
  bold: {
    rung: 2,
    motionClass: "mechanical",
    means: "a capital B for bold: the letter gets heavier",
    says: "The letter stays put while a second strike of it slides out to the right, which thickens the stem and both bowls. It holds the heavier weight for a moment, then slides back.",
    whyRung: "Bold is about weight, and one line cannot get thicker without looking stretched. Striking the same letter twice, as a typewriter does, adds real weight.",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const letter = shapeContainer(svg).querySelector("path");
      if (!letter) throw new Error("Expected a letter B");
      const strike = addExtra(letter.parentNode, "path", { d: letter.getAttribute("d"), visibility: "hidden" });
      // 1.5u keeps both counters more than 5u wide and the right edge 4u inside the canvas.
      const shift = keys([[0, 0], [220, 1.5], [400, 1.5], [700, 0]], "inOut");
      ctx.morph({
        duration: 700,
        onUpdate(_u, ms) {
          const dx = shift(ms);
          // Two copies in one place would darken the soft edges, so the second strike is hidden at rest.
          strike.setAttribute("visibility", dx < 0.01 ? "hidden" : "visible");
          strike.setAttribute("transform", `translate(${dx.toFixed(3)} 0)`);
        },
      });
    },
  },
  },

  ...{
  // italic: the foot stays on the baseline while the top slides, so the stem shears instead of turning
  italic: {
    rung: 1,
    motionClass: "mechanical",
    means: "a slanted letter I for italic: upright type leans over",
    says: "The foot stays on the baseline. The top slides back until the letter stands upright, waits for a beat, then leans forward into its slant.",
    whyRung: "Italic is a slant, so showing the upright letter first makes the lean easy to see. The three lines already there can do it with nothing added.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const [head, stem, foot] = shapeContainer(svg).querySelectorAll("path");
      if (!foot) throw new Error("Expected a head, a stem and a foot");
      const headRest = head.getAttribute("d");
      const stemRest = stem.getAttribute("d");
      const h = head.getBBox();
      const f = foot.getBBox();
      const headMid = h.x + h.width / 2;
      const footMid = f.x + f.width / 2;
      const upright = footMid - headMid;
      const slide = keys([[0, 0], [220, upright], [340, upright], [590, 0.5], [720, 0]], "inOut");
      const n = (v) => v.toFixed(3);
      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const dx = slide(ms);
          head.setAttribute("d", dx === 0 ? headRest : `M${n(h.x + dx)} ${n(h.y)}h${n(h.width)}`);
          stem.setAttribute("d", dx === 0 ? stemRest : `M${n(headMid + dx)} ${n(h.y)}L${n(footMid)} ${n(f.y)}`);
        },
      });
    },
  },
  },

  ...{
  // keyboard-hide: the bottom edge holds while the top edge and the keys sink behind it
  "keyboard-hide": {
    rung: 1,
    motionClass: "mechanical",
    means: "a keyboard above a down arrow: the keyboard goes away",
    says: "The arrow dips first. The top edge and the keys follow it down behind the bottom edge until only a thin bar is left, then the keyboard comes back up.",
    whyRung: "Hiding the keyboard means it sinks out of view, and its own frame and keys can do that. The bottom edge stays still, so you can see where it went.",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const parts = [...shapeContainer(svg).children];
      const frame = parts[0];
      const arrow = parts[parts.length - 1];
      const keycaps = parts.slice(1, -1);
      if (frame?.tagName.toLowerCase() !== "rect" || !keycaps.length) throw new Error("Expected a keyboard frame, keys and an arrow");
      const [x, y, width, height, rx] = ["x", "y", "width", "height", "rx"].map((name) => Number(frame.getAttribute(name)));
      const rest = ["y", "height", "rx"].map((name) => [name, frame.getAttribute(name)]);
      const floor = y + height;
      // The keys are cut off at the bottom edge, so they never show below the frame.
      const clip = wrapPart(keycaps, [12, 12]);
      clip.setAttribute("clip-path", `url(#${addClipRect(svg, x, y, width, height)})`);
      const caps = wrapPart(keycaps, [12, 12]);
      // 8u leaves a bar 4u high with 2u of paper inside it: still a shape at 16 px.
      const sink = keys([[0, 0], [50, 0], [300, height - 4], [440, height - 4], [800, 0]], "inOut");
      const dip = keys([[0, 0], [180, 0.6], [440, 0.6], [700, 0]], "inOut");
      ctx.morph({
        duration: 800,
        onUpdate(_u, ms) {
          const dy = sink(ms);
          if (dy === 0) {
            for (const [name, value] of rest) frame.setAttribute(name, value);
          } else {
            frame.setAttribute("y", (y + dy).toFixed(3));
            frame.setAttribute("height", (floor - y - dy).toFixed(3));
            frame.setAttribute("rx", Math.min(rx, (height - dy) / 2).toFixed(3));
          }
        },
      });
      ctx.track(caps, { y: sink }, 800);
      ctx.track(wrapPart(arrow, [12, 20]), { y: dip }, 800);
    },
  },
  },
};
