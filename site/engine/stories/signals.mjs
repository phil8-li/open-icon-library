/** Open Icon Library stories — category: signals (32 icons). */
/**
 * Pure-flat @matteodotsui storytelling animations for the signals category.
 * Built strictly on the icon-animation skill (Story -> Clarity -> Delight; L-01..L-62):
 * - Pure flat currentColor ink only (zero gradients, glows, shadows, or stroke scaling)
 * - Exact SVG geometry, child indices, subpaths, and pivot origins
 * - Coupled multi-body springs, crisp geometric masks/clips, and calm Ma apex holds
 */

import {
  EASES,
  SPRINGS,
  addClipRect,
  addExtra,
  addMask,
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
  wrapWhole,
} from "../story-builders.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Shared class helper for exclamation alert badges (circle-alert, shield-alert, triangle-alert, download-shield).
 * Outer badge holds rock-steady while the exclamation stem rises, strikes down, and the dot recoils on its own spring (L-47, L-52).
 */
function exclamationStrike({
  stemLift = -1.7,
  dotRecoil = 1.0,
  stemOrigin = [12, 10],
  dotOrigin = [12, 17],
  compound = false,
  means,
  says,
}) {
  return {
    rung: 1,
    motionClass: "signals",
    means,
    says,
    whyRung: "Outer badge holds firm while stem and dot act as two coupled pieces: stem strikes down and dot recoils on its own spring (L-47, L-52).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      let stemEl;
      let dotEl;
      if (compound && kids[1]) {
        const parts = explodePath(kids[1]);
        stemEl = parts[0];
        dotEl = parts[1];
      } else {
        stemEl = kids[1];
        dotEl = kids[2];
      }
      if (!stemEl || !dotEl) return;

      const stem = wrapPart(stemEl, stemOrigin);
      const dot = wrapPart(dotEl, dotOrigin);

      // Stem lifts cleanly with a crisp damped chime tilt, strikes slightly past rest, and settles
      ctx.track(
        stem,
        {
          y: keys(
            [
              [0, 0],
              [140, stemLift],
              [210, stemLift],
              [310, 0.55],
              [430, -0.22],
              [560, 0.08],
              [700, 0],
              [760, 0],
            ],
            "soft"
          ),
          rotate: swing({ peak: 10, period: 205, decay: 0.44, cycles: 2.0, at: 20 }),
        },
        760
      );

      // Dot recoils downward on impact and springs back briskly
      ctx.track(
        dot,
        {
          y: lunge(dotRecoil, {
            at: 265,
            anticipate: 0,
            out: 95,
            hold: 45,
            ease: "out",
            spring: SPRINGS.brisk,
          }),
        },
        760
      );
    },
  };
}

/**
 * Shared class helper for flask bubbling (flask-conical & source-experiment, L-47).
 * Liquid meniscus ripples softly via ctx.morph while 3 flat bubbles rise from the liquid line up the neck and stay on hover (L-09, L-14).
 */
function flaskBubbleStory({ means, says, whyRung }) {
  return {
    rung: 2,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: true,
    duration: 500,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const meniscus = c.children[1];

      // Liquid meniscus ripples as bubbles nucleate and holds a buoyant arc while hovered
      if (meniscus && meniscus.tagName.toLowerCase() === "path") {
        ctx.morph({
          duration: 480,
          onUpdate(u) {
            const rise = EASES.out(u) * 1.15;
            const env = Math.sin(Math.PI * u) * Math.exp(-1.4 * u);
            const wave = Math.sin(u * Math.PI * 3) * 1.0 * env;
            const d =
              u <= 0.01
                ? "M6.453 15h11.094"
                : `M6.453 15 Q9.2 ${(15 - rise - wave).toFixed(2)} 12 ${(15 - rise * 0.85).toFixed(2)} T17.547 15`;
            meniscus.setAttribute("d", d);
          },
        });
      }

      // Three crisp bubbles nucleate at the y=14.8 liquid line and rise inside the inner cone & neck channel with clean wall clearance
      const bubbles = [
        { cx: 10.6, startY: 14.8, endY: 12.0, r: 1.0, delay: 0 },
        { cx: 12.9, startY: 14.8, endY: 11.2, r: 0.95, delay: 90 },
        { cx: 12.0, startY: 14.8, endY: 5.4, r: 0.78, delay: 170 },
      ];
      for (const b of bubbles) {
        const dot = addExtra(c, "circle", {
          cx: b.cx,
          cy: b.startY,
          r: b.r,
          fill: "currentColor",
          stroke: "none",
          opacity: "0",
        });
        ctx.waapi(
          dot,
          [
            { offset: 0, transform: "translate(0px, 0px)", opacity: 0 },
            { offset: 0.22, opacity: 1 },
            { offset: 1, transform: `translate(0px, ${(b.endY - b.startY).toFixed(2)}px)`, opacity: 1 },
          ],
          { duration: 310, delay: b.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
      }
    },
  };
}

/**
 * Shared class helper for source app documents (source-app-doc & source-app-artifact, L-47).
 * Document sheet holds steady while its inner 4-point white star turns 90° with a crisp twinkle and the line sweeps across.
 */
function sourceAppDocStory({ means, says, whyRung }) {
  return {
    rung: 1,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const star = wrapPart(paths[2], [11.8, 12.5]);
      ctx.track(
        star,
        {
          rotate: settle(90, { from: 0, spring: SPRINGS.brisk }),
          opacity: keys([[0, 1], [120, 0.42], [280, 1], [780, 1]], "soft"),
        },
        780
      );
      if (paths[3]) {
        ctx.draw(paths[3], { duration: 540, delay: 130, mode: "retract-draw", ease: "draw" });
      }
    },
  };
}

/**
 * Shared class helper for 5-point stars (star & star-filled, L-47, L-56, L-61).
 * Turns smoothly 72° onto its 5-fold resting symmetry while 5 radial valley glints pop outward;
 * outlined star adds a crisp inner 4-point twinkle, filled star adds a pure-flat diagonal mask glint sweep.
 */
function starTwinkleStory({ filled = false, means, says, whyRung }) {
  // Exact 5-fold symmetry centroid of the Lucide star path with its translate(0, 0.45): (12, 12.97)
  const cx = 12;
  const cy = 12.97;
  // Five valley ticks radiating from r=8.4 to r=10.7 cleanly clear of the star's concave valleys
  const valleyGlints = [
    { d: "M7.06 6.17 L5.71 4.31", delay: 210 },
    { d: "M16.94 6.17 L18.29 4.31", delay: 245 },
    { d: "M19.99 15.57 L22.18 16.28", delay: 280 },
    { d: "M12.00 21.37 L12.00 23.67", delay: 315 },
    { d: "M4.01 15.57 L1.82 16.28", delay: 350 },
  ];

  return {
    rung: 2,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const starPart = wrapWhole(svg, [cx, cy]);

      // Crisp 72° 5-fold symmetry twinkle turn (calm speed, lands cleanly on rest)
      ctx.track(
        starPart,
        {
          rotate: settle(72, { from: 0, spring: SPRINGS.soft }),
        },
        840
      );

      if (filled) {
        // Pure-flat diagonal knockout glint sweep via SVG <mask> (zero gradients, zero glows)
        const { id, mask } = addMask(svg);
        const slash = document.createElementNS(SVG_NS, "line");
        slash.setAttribute("x1", "2");
        slash.setAttribute("y1", "22");
        slash.setAttribute("x2", "22");
        slash.setAttribute("y2", "2");
        slash.setAttribute("stroke", "black");
        slash.setAttribute("stroke-width", "2.6");
        slash.setAttribute("stroke-linecap", "round");
        mask.appendChild(slash);
        starPart.setAttribute("mask", `url(#${id})`);

        ctx.waapi(
          slash,
          [
            { offset: 0, transform: "translate(-18px, -18px)" },
            { offset: 0.16, transform: "translate(-18px, -18px)", easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
            { offset: 0.72, transform: "translate(18px, 18px)" },
            { offset: 1, transform: "translate(18px, 18px)" },
          ],
          { duration: 840, easing: "linear", fill: "both" }
        );
      } else {
        // Crisp inner 4-point flat spark twinkling inside the hollow outlined star
        const centerSpark = addExtra(svg, "path", {
          d: "M12 10.2 l0.45 1.8 1.8 0.45 -1.8 0.45 -0.45 1.8 -0.45 -1.8 -1.8 -0.45 1.8 -0.45 Z",
          fill: "currentColor",
          stroke: "none",
          opacity: "0",
        });
        centerSpark.style.transformBox = "view-box";
        centerSpark.style.transformOrigin = "12px 12.45px";
        ctx.track(
          centerSpark,
          {
            rotate: keys([[180, 0], [560, 90], [840, 90]], "soft"),
            opacity: keys([[0, 0], [200, 0], [320, 1], [500, 1], [680, 0], [840, 0]], "soft"),
          },
          840
        );
      }

      // Five crisp flat radial glint ticks shoot outward from valleys, hold briefly, and retract away cleanly
      for (const g of valleyGlints) {
        const tick = addExtra(svg, "path", {
          d: g.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
          opacity: "0",
        });
        const L = tick.getTotalLength();
        tick.style.strokeDasharray = `${L} ${L + 4}`;
        tick.style.strokeDashoffset = `${L}`;
        ctx.waapi(
          tick,
          [
            { offset: 0, strokeDashoffset: `${L}`, opacity: 0 },
            { offset: 0.3, strokeDashoffset: "0", opacity: 1 },
            { offset: 0.62, strokeDashoffset: "0", opacity: 1 },
            { offset: 1, strokeDashoffset: `${(-L).toFixed(2)}`, opacity: 0 },
          ],
          { duration: 400, delay: g.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
        );
      }
    },
  };
}

/**
 * Shared class helper for assistant monograms with a held 4-point spark in their natural notch (L-47, L-14).
 */
function monogramSparkStory({ cx, cy, r = 2.9, letterRotate = 0, letterDy = 0, means, says, whyRung }) {
  const k = +(r * 0.26).toFixed(2);
  const d = `M${cx} ${(cy - r).toFixed(2)} Q${(cx + k).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + r).toFixed(2)} ${cy} Q${(cx + k).toFixed(2)} ${(cy + k).toFixed(2)} ${cx} ${(cy + r).toFixed(2)} Q${(cx - k).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - r).toFixed(2)} ${cy} Q${(cx - k).toFixed(2)} ${(cy - k).toFixed(2)} ${cx} ${(cy - r).toFixed(2)} Z`;
  return {
    rung: 2,
    motionClass: "signals",
    means,
    says,
    whyRung,
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const letterEl = c.children[0];
      if (letterEl && (letterRotate || letterDy)) {
        const letter = wrapPart(letterEl, [12, 12]);
        const tracks = {};
        if (letterRotate) tracks.rotate = go(letterRotate, { dur: 340, ease: "spring", spring: SPRINGS.soft });
        if (letterDy) tracks.y = go(letterDy, { dur: 340, ease: "spring", spring: SPRINGS.soft });
        ctx.track(letter, tracks, 380);
      }
      const spark = addExtra(svg, "path", {
        d,
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      spark.style.transformBox = "view-box";
      spark.style.transformOrigin = `${cx}px ${cy}px`;
      ctx.track(
        spark,
        {
          rotate: go(90, { dur: 340, ease: "spring", spring: SPRINGS.soft }),
          opacity: go(1, { dur: 200, ease: "out" }),
        },
        380
      );
    },
  };
}

export const STORIES = {
  // 9. bell — 2-body coupled pendulum: clapper swings first on its own shorter period and drives the heavier bell shell 55ms later (L-52)
  bell: {
    rung: 1,
    motionClass: "signals",
    means: "a bell: its clapper strikes the shell to ring",
    says: "The clapper launches first on a brisk spring and drives the heavier bell shell 55 ms later, swinging slightly out of phase before both settle.",
    whyRung: "Two coupled physical pendulums: driver first on a shorter period, driven shell second from its crown pivot (L-52).",
    holds: false,
    duration: 940,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      // paths[0] = clapper arc at y=21..22; paths[1] = bell shell crowned at (12, 2.5)
      const clapper = wrapPart(paths[0], [12, 12]);
      const shell = wrapPart(paths[1], [12, 2.5]);

      // Clapper leads right (-deg swings hanging tip right), brisker natural period (240ms)
      ctx.track(
        clapper,
        {
          rotate: swing({ peak: -22, period: 240, decay: 0.54, cycles: 3.0, at: 0 }),
          x: swing({ peak: 0.9, period: 240, decay: 0.54, cycles: 3.0, at: 0 }),
        },
        940
      );

      // Shell answers 55ms later from crown pivot on a heavier, slower natural period (310ms)
      ctx.track(
        shell,
        {
          rotate: swing({ peak: -16, period: 310, decay: 0.5, cycles: 2.5, at: 55 }),
        },
        940
      );
    },
  },

  // 17. building-2 — lobby door and 4 exact window bays light up cleanly floor-by-floor bottom to top, holding on hover
  "building-2": {
    rung: 2,
    motionClass: "signals",
    means: "an office building: its floors light up",
    says: "The tower holds firm while the ground lobby and upper window bays brighten floor by floor from bottom to top and stay lit on hover.",
    whyRung: "A building has no moving parts; lighting exact lobby and window bays bottom-to-top conveys occupancy in flat ink (L-14).",
    holds: true,
    duration: 460,
    animate(svg, ctx) {
      // Exact window strokes in SVG are at (8.5, 11), (15.5, 11), (8.5, 6.5), (15.5, 6.5); door interior is x=10..14, y=16.8..21
      const lobbyClip = addClipRect(svg, 9.8, 16.6, 4.4, 4.6, 1.4);
      const lobbyGroup = addExtra(svg, "g", { "clip-path": `url(#${lobbyClip})` });
      const lobbyFill = addExtra(lobbyGroup, "rect", {
        x: "9.8",
        y: "16.6",
        width: "4.4",
        height: "4.6",
        fill: "currentColor",
        stroke: "none",
      });
      ctx.waapi(
        lobbyFill,
        [
          { offset: 0, transform: "translate(0px, 4.8px)", opacity: 0 },
          { offset: 0.25, opacity: 1 },
          { offset: 1, transform: "translate(0px, 0px)", opacity: 1 },
        ],
        { duration: 200, delay: 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );

      const baySpecs = [
        { cx: 8.5, cy: 11, delay: 95 },
        { cx: 15.5, cy: 11, delay: 140 },
        { cx: 8.5, cy: 6.5, delay: 220 },
        { cx: 15.5, cy: 6.5, delay: 265 },
      ];
      for (const b of baySpecs) {
        const bx = b.cx - 1.6;
        const by = b.cy - 1.2;
        const clip = addClipRect(svg, bx, by, 3.2, 2.4, 0.6);
        const grp = addExtra(svg, "g", { "clip-path": `url(#${clip})` });
        const pane = addExtra(grp, "rect", {
          x: bx.toFixed(2),
          y: by.toFixed(2),
          width: "3.2",
          height: "2.4",
          rx: "0.6",
          fill: "currentColor",
          stroke: "none",
        });
        ctx.waapi(
          pane,
          [
            { offset: 0, transform: "translate(0px, 2.6px)", opacity: 0 },
            { offset: 0.25, opacity: 1 },
            { offset: 1, transform: "translate(0px, 0px)", opacity: 1 },
          ],
          { duration: 190, delay: b.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
        );
      }
    },
  },

  // 18. calendar — crisp date-picker ring glides across the grid from day 1 to day 2 and settles onto the chosen date (holds: true)
  calendar: {
    rung: 2,
    motionClass: "signals",
    means: "a calendar: a date is picked",
    says: "A crisp flat selection ring scans from the first date onto the center day dot, emphasizing the picked date while hovered.",
    whyRung: "Scanning and locking onto a date shows how a person uses a calendar and holds cleanly as a hover state (L-14).",
    holds: true,
    duration: 420,
    animate(svg, ctx) {
      const ring = addExtra(svg, "circle", {
        cx: "7",
        cy: "13",
        r: "2.15",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.35",
        opacity: "0",
      });
      ring.style.transformBox = "view-box";
      ring.style.transformOrigin = "7px 13px";
      ctx.track(
        ring,
        {
          x: settle(5, { from: 0, at: 55, spring: SPRINGS.soft }),
          opacity: keys([[0, 0], [85, 1], [420, 1]], "out"),
        },
        420
      );

      // Crisp filled accent emphasis dot locks on the picked center date (12, 13) with clean halo inside ring
      const emphasis = addExtra(svg, "circle", {
        cx: "12",
        cy: "13",
        r: "0.95",
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      ctx.waapi(
        emphasis,
        [
          { offset: 0, opacity: 0 },
          { offset: 1, opacity: 1 },
        ],
        { duration: 150, delay: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );
    },
  },

  // 24. circle-alert
  "circle-alert": exclamationStrike({
    stemLift: -1.7,
    dotRecoil: 1.0,
    stemOrigin: [12, 10],
    dotOrigin: [12, 17],
    means: "an alert badge: it signals attention",
    says: "The outer ring holds firm while the exclamation stem rises, strikes down, and the dot recoils on its own spring.",
  }),

  // 25. circle-check
  "circle-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a checked circle: confirmation ticked inside",
    says: "The circle holds whole while the inner checkmark ticks cleanly from left to right.",
    whyRung: "Ticking a checkmark is a drawing act; the outer ring stays rock-steady.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const checkEl = c.children[1];
      if (!checkEl) return;
      ctx.draw(checkEl, { duration: 700, mode: "retract-draw", ease: "draw" });
    },
  },

  // 26. circle-dot — tactile radio click in place: crisp press-in, selected dot bloom, Ma hold, clean return (L-54, L-61)
  "circle-dot": {
    rung: 1,
    motionClass: "signals",
    means: "a radio button: it clicks and selects in place",
    says: "The outer ring holds still while the center dot depresses briefly, blooms into a solid selected fill, holds a calm beat, and returns.",
    whyRung: "A clicked control shows press then answer in place with zero travel or stroke scaling (L-54, L-61).",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const dot = c.children[1];
      if (!dot) return;
      dot.setAttribute("fill", "currentColor");
      // Animate SVG geometric CSS property `r` natively via WAAPI (zero scale(), crisp compositor playback)
      ctx.waapi(
        dot,
        [
          { offset: 0, r: "1px", easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { offset: 0.14, r: "0.55px", easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { offset: 0.36, r: "4.1px", easing: "ease-out" },
          { offset: 0.44, r: "3.9px" },
          { offset: 0.68, r: "3.9px", easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
          { offset: 0.94, r: "1px" },
          { offset: 1, r: "1px" },
        ],
        { duration: 690, easing: "linear", fill: "both" }
      );
    },
  },

  // 28. circle-stop — pure-flat SVG <mask> inner stop-detent press in place (L-54, L-61, works identically on any theme)
  "circle-stop": {
    rung: 2,
    motionClass: "signals",
    means: "a stop button: it halts firmly in place",
    says: "A crisp geometric detent frame cuts cleanly into the solid stop key in place, holds a calm beat, and releases back to solid rest.",
    whyRung: "A stop key presses in place without traveling or scaling; a true SVG mask keeps pure flat ink on every surface (L-54, L-59).",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const { id, mask } = addMask(svg);
      const detent = document.createElementNS(SVG_NS, "path");
      detent.setAttribute("d", "M7.2 8.4 A1.2 1.2 0 0 1 8.4 7.2 H15.6 A1.2 1.2 0 0 1 16.8 8.4 V15.6 A1.2 1.2 0 0 1 15.6 16.8 H8.4 A1.2 1.2 0 0 1 7.2 15.6 Z");
      detent.setAttribute("fill", "none");
      detent.setAttribute("stroke", "black");
      detent.setAttribute("stroke-width", "1.9");
      detent.setAttribute("stroke-linecap", "round");
      detent.setAttribute("stroke-linejoin", "round");
      mask.appendChild(detent);
      c.setAttribute("mask", `url(#${id})`);

      const L = detent.getTotalLength();
      detent.style.strokeDasharray = `${L} ${L + 4}`;
      detent.style.strokeDashoffset = `${L}`;
      ctx.waapi(
        detent,
        [
          { offset: 0, strokeDashoffset: `${L}`, strokeOpacity: 0 },
          { offset: 0.06, strokeDashoffset: `${L}`, strokeOpacity: 1, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { offset: 0.36, strokeDashoffset: "0", strokeOpacity: 1 },
          { offset: 0.64, strokeDashoffset: "0", strokeOpacity: 1, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
          { offset: 0.94, strokeDashoffset: `${(-L).toFixed(2)}`, strokeOpacity: 1 },
          { offset: 1, strokeDashoffset: `${(-L).toFixed(2)}`, strokeOpacity: 0 },
        ],
        { duration: 660, easing: "linear", fill: "both" }
      );
    },
  },

  // 31. clipboard-check — checkmark ticks onto the board, then the metal top clip snaps down gently to clamp it (L-35)
  "clipboard-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a checklist board: an item is checked off",
    says: "The checkmark ticks cleanly onto the board and the top metal clip snaps down gently to lock the completed page.",
    whyRung: "Main drawing beat plays first, then the secondary clip settle confirms completion (L-35).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const clipEl = c.children[1];
      const checkEl = c.children[2];
      if (checkEl) {
        ctx.draw(checkEl, { duration: 600, mode: "retract-draw", ease: "draw" });
      }
      if (clipEl) {
        const clip = wrapPart(clipEl, [12, 4.25]);
        ctx.track(
          clip,
          {
            y: lunge(0.9, { at: 410, anticipate: 0, out: 100, hold: 60, ease: "out", spring: SPRINGS.brisk }),
          },
          780
        );
      }
    },
  },

  // 44. ellipsis — three dots cascade left-to-right in a clean, fully settled reading wave
  ellipsis: {
    rung: 1,
    motionClass: "signals",
    means: "more options dots: a rhythmic three-dot wave",
    says: "The three dots lift sequentially left to right, breathe briefly at peak, and spring cleanly onto the center line.",
    whyRung: "Three separate filled dots carry a crisp wave with constant dot radius and full settle time.",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const dots = [...svg.querySelectorAll("circle")];
      dots.forEach((dot, idx) => {
        const g = wrapPart(dot, [Number(dot.getAttribute("cx")), 12]);
        ctx.track(
          g,
          {
            y: lunge(-3.0, {
              at: idx * 100,
              anticipate: 0,
              out: 140,
              hold: 70,
              ease: "out",
              spring: SPRINGS.brisk,
            }),
          },
          840
        );
      });
    },
  },

  // 53. flask-conical — liquid meniscus ripples and 3 flat bubbles rise cleanly inside the cone & neck, staying while hovered
  "flask-conical": flaskBubbleStory({
    means: "a lab flask: bubbles rise from the liquid",
    says: "The liquid meniscus ripples softly as three bubbles rise from the liquid line up through the neck and linger on hover.",
    whyRung: "Bubbles emit directly from their source at the liquid line inside the real flask walls and hold on hover (L-09, L-14).",
  }),

  // 67. icon-keyline — 4 orthogonal crosshairs and an inner keyline construction circle draw from center and hold on hover
  "icon-keyline": {
    rung: 2,
    motionClass: "signals",
    means: "an icon keyline grid: construction guides align to the center",
    says: "Four hairline crosshairs and a concentric keyline ring draw outward around the center dot and stay visible on hover.",
    whyRung: "Revealing orthogonal axes plus the keyline circle makes the geometric grid unmistakable at 24 px (L-14, L-59).",
    holds: true,
    duration: 420,
    animate(svg, ctx) {
      const dot = svg.querySelector("circle");
      const axes = [
        "M12 12 L12 4",
        "M12 12 L20 12",
        "M12 12 L12 20",
        "M12 12 L4 12",
      ];
      axes.forEach((d, idx) => {
        const line = addExtra(svg, "path", {
          d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.2",
          "stroke-opacity": "0.55",
          "stroke-linecap": "round",
        });
        if (dot) svg.insertBefore(line, dot);
        ctx.draw(line, { duration: 220, delay: idx * 25, mode: "appear" });
      });

      const keyCircle = addExtra(svg, "path", {
        d: "M12 5.6 A6.4 6.4 0 1 1 11.99 5.6 Z",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.1",
        "stroke-opacity": "0.45",
      });
      if (dot) svg.insertBefore(keyCircle, dot);
      ctx.draw(keyCircle, { duration: 300, delay: 90, mode: "appear" });
    },
  },

  // 69. info — circle holds while the 'i' stem perks slightly and its dot lifts cleanly above it, breathing at peak (L-61)
  info: {
    rung: 1,
    motionClass: "signals",
    means: "an info badge: the 'i' perks up to clarify",
    says: "The outer ring holds steady while the 'i' stem lifts subtly and its dot rises cleanly above it, pausing briefly before settling.",
    whyRung: "Two-part coupled lift on the 'i' keeps the outer ring calm while giving the badge a crisp, readable beat (L-52, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const stem = wrapPart(c.children[1], [12, 14]);
      const dot = wrapPart(c.children[2], [12, 8]);
      ctx.track(
        stem,
        {
          y: lunge(-0.9, { at: 0, anticipate: 0, out: 140, hold: 120, ease: "out", spring: SPRINGS.home }),
        },
        720
      );
      ctx.track(
        dot,
        {
          y: lunge(-2.1, { at: 35, anticipate: 0, out: 150, hold: 130, ease: "out", spring: SPRINGS.brisk }),
        },
        720
      );
    },
  },

  // 74. lightbulb — flat tungsten filament warms up inside the bulb first, then 5 crisp flat rays bloom radially from the crown (holds: true)
  lightbulb: {
    rung: 2,
    motionClass: "signals",
    means: "a lightbulb: its filament ignites and shines",
    says: "A crisp filament draws up inside the bulb glass first, then five pure-flat rays bloom radially from the crown and stay lit on hover.",
    whyRung: "Lighting starts at the source inside the bulb (filament) before rays bloom outward and hold as a hover state (L-09, L-14, L-35).",
    holds: true,
    duration: 440,
    animate(svg, ctx) {
      // Beat 1: Pure-flat filament draws smoothly inside the bulb dome (inner glass centered at 12,10, r=6)
      const filament = addExtra(svg, "path", {
        d: "M10.5 14.8 V11.5 L12 9.9 L13.5 11.5 V14.8",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.5",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
      ctx.draw(filament, { duration: 210, delay: 0, mode: "appear" });

      // Beat 2: Five flat rays bloom from crown outward at r=9.5 -> 11.4 around (12, 10)
      const rays = [
        { d: "M12 0.5 L12 -1.3", delay: 110 },
        { d: "M5.28 3.28 L3.94 1.94", delay: 155 },
        { d: "M18.72 3.28 L20.06 1.94", delay: 155 },
        { d: "M2.54 9.17 L0.64 9.01", delay: 200 },
        { d: "M21.46 9.17 L23.36 9.01", delay: 200 },
      ];
      for (const r of rays) {
        const ray = addExtra(svg, "path", {
          d: r.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.8",
          "stroke-linecap": "round",
        });
        ctx.draw(ray, { duration: 220, delay: r.delay, mode: "appear" });
      }
    },
  },

  // 85. message-circle — 3 typing dots spring sequentially into the bubble center and stay while hovered (L-14)
  "message-circle": {
    rung: 2,
    motionClass: "signals",
    means: "a chat bubble: a reply is being typed",
    says: "Three typing dots spring cleanly into place left to right inside the speech bubble and stay while hovered.",
    whyRung: "Empty speech bubble gains spring-settled typing dots that hold while hovered (L-14).",
    holds: true,
    duration: 460,
    animate(svg, ctx) {
      [8.0, 11.8, 15.6].forEach((cx, idx) => {
        const dot = addExtra(svg, "circle", {
          cx,
          cy: "11.5",
          r: "1.2",
          fill: "currentColor",
          stroke: "none",
          opacity: "0",
        });
        dot.style.transformBox = "view-box";
        dot.style.transformOrigin = `${cx}px 11.5px`;
        const at = idx * 80;
        ctx.track(
          dot,
          {
            y: settle(0, { from: 2.2, at, spring: SPRINGS.brisk }),
            opacity: keys([[at, 0], [at + 95, 1], [460, 1]], "out"),
          },
          460
        );
      });
    },
  },

  // 86. microphone — 4 crisp sound-wave arcs radiate beside the upper capsule grille (clear of cradle tips at y=10!) and hold on hover
  microphone: {
    rung: 2,
    motionClass: "signals",
    means: "a microphone: it picks up voice waves",
    says: "Two pairs of crisp sound-wave arcs draw symmetrically beside the upper capsule grille, clear of the cradle, and stay while hovered.",
    whyRung: "Sound arcs emit directly from the upper grille without colliding with the cradle and hold on hover (L-09, L-14).",
    holds: true,
    duration: 400,
    animate(svg, ctx) {
      // Capsule sits at x=9..15, y=2..15; cradle tips sit at (5,10) and (19,10) -> keep arcs above y=9.4!
      const arcs = [
        { d: "M5.6 3.6 a3.6 3.6 0 0 0 0 4.4", delay: 0 },
        { d: "M18.4 3.6 a3.6 3.6 0 0 1 0 4.4", delay: 0 },
        { d: "M3.0 2.2 a6.2 6.2 0 0 0 0 7.2", delay: 95 },
        { d: "M21.0 2.2 a6.2 6.2 0 0 1 0 7.2", delay: 95 },
      ];
      for (const a of arcs) {
        const el = addExtra(svg, "path", {
          d: a.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
        });
        ctx.draw(el, { duration: 240, delay: a.delay, mode: "appear" });
      }
    },
  },

  // 103. phone — incoming ring-wave arcs radiate in the open upper-right quadrant on their own rhythm while the handset lifts slightly and rings (L-52)
  phone: {
    rung: 2,
    motionClass: "signals",
    means: "a telephone handset: it rings with incoming sound waves",
    says: "Two sound arcs pulse out from the receiver into the upper-right space while the handset lifts slightly to ring and settles back on the hook.",
    whyRung: "Handset and sound lines move on separate coupled rhythms rather than a rigid whole-glyph wobble (L-09, L-52).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const handset = wrapWhole(svg, [11, 13]);

      // Handset lifts subtly off the hook while ringing with a tight damped oscillation
      ctx.track(
        handset,
        {
          x: breathe(-0.8, { at: 0, out: 120, hold: 340, back: 240 }),
          y: breathe(-0.8, { at: 0, out: 120, hold: 340, back: 240 }),
          rotate: swing({ peak: 11, period: 165, decay: 0.52, cycles: 3.5, at: 30 }),
        },
        840
      );

      // Two crisp flat ring arcs pulse outward from the receiver into the open upper-right quadrant
      const waves = [
        { d: "M13.4 6.4 A5.2 5.2 0 0 1 17.6 10.6", delay: 0 },
        { d: "M13.7 3.2 A8.4 8.4 0 0 1 20.8 10.3", delay: 110 },
      ];
      for (const w of waves) {
        const arc = addExtra(svg, "path", {
          d: w.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
          opacity: "0",
        });
        ctx.waapi(
          arc,
          [
            { offset: 0, opacity: 0 },
            { offset: 0.18, opacity: 1 },
            { offset: 0.42, opacity: 0.25 },
            { offset: 0.65, opacity: 1 },
            { offset: 1, opacity: 0 },
          ],
          { duration: 680, delay: w.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    },
  },

  // 113. qr-code — four viewfinder brackets lock inward around the code while an optical scan line sweeps top to bottom
  "qr-code": {
    rung: 2,
    motionClass: "signals",
    means: "a QR code: viewfinder brackets lock as an optical beam scans",
    says: "The four corner brackets tighten gently onto the code while a crisp scan line sweeps from top to bottom and releases.",
    whyRung: "Exploding the four corner brackets lets the camera frame physically lock onto the target while scanning (L-59).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const firstPath = svg.querySelector("path");
      if (firstPath) {
        const brackets = explodePath(firstPath);
        const dirs = [
          [0.75, 0.75],   // TL
          [-0.75, 0.75],  // TR
          [0.75, -0.75],  // BL
          [-0.75, -0.75], // BR
        ];
        brackets.forEach((b, i) => {
          const [dx, dy] = dirs[i] || [0, 0];
          const g = wrapPart(b, [12, 12]);
          ctx.track(
            g,
            {
              x: breathe(dx, { at: 0, out: 150, hold: 420, back: 220 }),
              y: breathe(dy, { at: 0, out: 150, hold: 420, back: 220 }),
            },
            820
          );
        });
      }

      const beam = addExtra(svg, "line", {
        x1: "5.5",
        x2: "18.5",
        y1: "5.5",
        y2: "5.5",
        stroke: "currentColor",
        "stroke-width": "1.6",
        "stroke-linecap": "round",
        opacity: "0",
      });
      ctx.waapi(
        beam,
        [
          { offset: 0, transform: "translate(0px, 0px)", opacity: 0 },
          { offset: 0.14, transform: "translate(0px, 0px)", opacity: 1 },
          { offset: 0.78, transform: "translate(0px, 13px)", opacity: 1 },
          { offset: 0.88, transform: "translate(0px, 13px)", opacity: 1 },
          { offset: 1, transform: "translate(0px, 13px)", opacity: 0 },
        ],
        { duration: 720, delay: 60, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
      );
    },
  },

  // 122. shield-alert
  "shield-alert": exclamationStrike({
    stemLift: -1.7,
    dotRecoil: 1.0,
    stemOrigin: [12, 10],
    dotOrigin: [12, 16.5],
    means: "a warning shield: it signals an urgent issue",
    says: "The shield holds firm while the inner exclamation stem rises, strikes down, and the dot recoils on its own spring.",
  }),

  // 123. shield-check
  "shield-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a verified shield: protection confirmed",
    says: "The shield holds firm while the inner checkmark ticks cleanly left to right.",
    whyRung: "Ticking a verification mark is a drawing act while the outer shield holds solid (L-21, L-47).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const checkEl = c.children[1];
      if (!checkEl) return;
      ctx.draw(checkEl, { duration: 700, mode: "retract-draw", ease: "draw" });
    },
  },

  // 127. smartphone — incoming notification pill drops into the screen with a crisp haptic buzz and side vibration ticks (L-52, L-61)
  smartphone: {
    rung: 2,
    motionClass: "signals",
    means: "a smartphone: it buzzes with an incoming notification",
    says: "The handset gives a brief haptic buzz with crisp side ticks as a flat notification pill slides down inside the screen, pauses, and retracts.",
    whyRung: "Replaces rigid whole-glyph wobbling with a real screen notification pill plus separate haptic marks (L-52, L-59, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const body = wrapWhole(svg, [12, 12]);

      // Brief, tight horizontal haptic buzz on arrival
      ctx.track(
        body,
        {
          x: swing({ peak: 0.9, period: 115, decay: 0.48, cycles: 2.5, at: 0 }),
        },
        840
      );

      // Clipped flat notification pill slides down inside the screen cavity (x=7..17, y=6.6..17.4)
      const screenClip = addClipRect(svg, 7, 6.6, 10, 10.8, 1.5);
      const pillGroup = addExtra(svg, "g", { "clip-path": `url(#${screenClip})` });
      const pill = addExtra(pillGroup, "rect", {
        x: "8.2",
        y: "8.0",
        width: "7.6",
        height: "2.4",
        rx: "1.2",
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      pill.style.transformBox = "view-box";
      pill.style.transformOrigin = "12px 9.2px";
      ctx.track(
        pill,
        {
          y: keys([[0, -3.2], [70, -3.2], [230, 0], [560, 0], [740, -3.2], [840, -3.2]], "soft"),
          opacity: keys([[0, 0], [70, 0], [160, 1], [560, 1], [720, 0], [840, 0]], "soft"),
        },
        840
      );

      // Separate flat haptic vibration arcs on left & right flanks (L-52)
      const ticks = [
        "M2.6 8.6 A4.8 4.8 0 0 0 2.6 13.4",
        "M21.4 8.6 A4.8 4.8 0 0 1 21.4 13.4",
      ];
      for (const d of ticks) {
        const arc = addExtra(svg, "path", {
          d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.5",
          "stroke-linecap": "round",
          opacity: "0",
        });
        ctx.waapi(
          arc,
          [
            { offset: 0, opacity: 0 },
            { offset: 0.22, opacity: 1 },
            { offset: 0.55, opacity: 0.3 },
            { offset: 0.78, opacity: 0.9 },
            { offset: 1, opacity: 0 },
          ],
          { duration: 420, delay: 10, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    },
  },

  // 130. source-app-doc
  "source-app-doc": sourceAppDocStory({
    means: "a source app document: its sparkle twinkles",
    says: "The document holds steady while its inner white sparkle turns 90 degrees with a crisp twinkle and the line sweeps across.",
    whyRung: "The internal 4-point star turns cleanly onto its symmetric silhouette while the drafted line draws across (L-56).",
  }),

  // 132. sparkles — three stars twinkle in staggered bursts with pure-flat pin-glints in the open corners (L-56, L-61)
  sparkles: {
    rung: 2,
    motionClass: "signals",
    means: "sparkles: stars twinkle in staggered bursts",
    says: "The main star turns 90 degrees while the companion star, plus glint, and two crisp flat corner sparks twinkle in staggered sequence.",
    whyRung: "Staggered twinkle, counter-turns, and crisp flat corner glints read as genuine light sparkling (L-56, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const [bigStar, smallStar] = explodePath(paths[0]);
      const plusGlint = wrapPart(paths[1], [20, 18.5]);

      ctx.track(wrapPart(bigStar, [9, 13.5]), { rotate: settle(90, { from: 0, spring: SPRINGS.soft }) }, 840);
      ctx.track(
        wrapPart(smallStar, [18, 6]),
        {
          rotate: settle(-90, { from: 0, at: 85, spring: SPRINGS.brisk }),
          opacity: keys([[0, 1], [115, 0.22], [280, 1], [840, 1]], "soft"),
        },
        840
      );
      ctx.track(
        plusGlint,
        {
          rotate: settle(90, { from: 0, at: 170, spring: SPRINGS.brisk }),
          opacity: keys([[0, 1], [195, 0.18], [370, 1], [840, 1]], "soft"),
        },
        840
      );

      // Two pure-flat pin-glints popping cleanly in the quiet negative-space corners
      const pinGlints = [
        { d: "M3.5 4.8 V7.6 M2.1 6.2 H4.9", delay: 140 },
        { d: "M13.8 18.8 V21.0 M12.7 19.9 H14.9", delay: 250 },
      ];
      for (const g of pinGlints) {
        const spark = addExtra(svg, "path", {
          d: g.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.4",
          "stroke-linecap": "round",
          opacity: "0",
        });
        ctx.waapi(
          spark,
          [
            { offset: 0, opacity: 0 },
            { offset: 0.28, opacity: 1 },
            { offset: 0.62, opacity: 1 },
            { offset: 1, opacity: 0 },
          ],
          { duration: 420, delay: g.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    },
  },

  // 136. star — crisp 72° 5-fold symmetry twinkle turn + inner 4-point twinkle + 5 flat radial valley glint ticks (L-56)
  star: starTwinkleStory({
    filled: false,
    means: "a star: it twinkles with crisp flat glints",
    says: "The star turns 72 degrees onto its five-fold symmetry as an inner spark and five flat valley glints flash and fade cleanly.",
    whyRung: "A turn alone does not sparkle; pairing a symmetry turn with flat radial valley glints tells the sparkle cleanly (L-56, L-61).",
  }),

  // 144. triangle-alert
  "triangle-alert": exclamationStrike({
    stemLift: -1.3,
    dotRecoil: 0.9,
    stemOrigin: [12, 11],
    dotOrigin: [12, 18],
    means: "a caution triangle: it signals a warning",
    says: "The warning triangle holds firm while the inner exclamation stem rises, strikes down, and the dot recoils on its own spring.",
  }),

  // 152. wifi-off — diagonal slash slices through while signal tiers lose connection ring-by-ring outer to inner
  "wifi-off": {
    rung: 3,
    motionClass: "signals",
    means: "offline wifi: a diagonal slash severs the signal",
    says: "The diagonal slash strokes cleanly across while the signal arcs dim tier by tier from outer ring to inner ring and recover.",
    whyRung: "Drawing the slash while extinguishing arcs outer-to-inner physically tells the signal being cut off.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // kids: 0=dot, 1=inner, 2=midL, 3=midR, 4=outerL, 5=outerR, 6=slash
      const slash = kids[kids.length - 1];
      ctx.draw(slash, { duration: 640, mode: "retract-draw", ease: "draw" });

      const tiers = [
        { els: [kids[4], kids[5]], delay: 90 },  // outer arcs first
        { els: [kids[2], kids[3]], delay: 175 }, // middle arcs second
        { els: [kids[1]], delay: 255 },          // inner arc third
      ];
      for (const tier of tiers) {
        for (const el of tier.els) {
          if (!el) continue;
          ctx.waapi(
            el,
            [
              { offset: 0, opacity: 1 },
              { offset: 0.25, opacity: 0.26 },
              { offset: 0.68, opacity: 0.26 },
              { offset: 1, opacity: 1 },
            ],
            { duration: 540, delay: tier.delay, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
          );
        }
      }
    },
  },

  // 155. assistant-monogram-cc — paired C letters open in a conversational call-and-response beat and spring back into lockup
  "assistant-monogram-cc": {
    rung: 1,
    motionClass: "signals",
    means: "a CC assistant monogram: paired letters respond together",
    says: "The left C opens slightly with a gentle tilt and the right C echoes 65 ms later before both spring cleanly back into lockup.",
    whyRung: "Two distinct filled letter shapes converse as physical peers with zero stroke scaling (L-52, L-61).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const leftC = wrapPart(c.children[0], [7, 12]);
      const rightC = wrapPart(c.children[1], [17.6, 12]);
      ctx.track(
        leftC,
        {
          x: lunge(-1.1, { at: 0, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
          rotate: lunge(-7, { at: 0, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
        },
        760
      );
      ctx.track(
        rightC,
        {
          x: lunge(1.1, { at: 65, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
          rotate: lunge(7, { at: 65, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
        },
        760
      );
    },
  },

  // 156. assistant-monogram-g — G leans slightly open as a crisp concave 4-point spark lights in its mouth at (20.1, 6.4), holds on hover
  "assistant-monogram-g": monogramSparkStory({
    cx: 20.1,
    cy: 6.4,
    r: 2.85,
    letterRotate: -5.5,
    means: "a G assistant monogram: an AI glint lights in its mouth",
    says: "The G leans open slightly as a crisp four-point spark turns into place inside its mouth and stays lit while hovered.",
    whyRung: "Couples a poised letterform opening with a 20px-legible flat four-point spark held cleanly on hover (L-09, L-14, L-59).",
  }),

  // 157. assistant-monogram-m — matching sibling: M settles slightly down as a crisp concave 4-point spark lights in its V valley at (12, 5.2), holds on hover
  "assistant-monogram-m": monogramSparkStory({
    cx: 12.0,
    cy: 5.2,
    r: 3.3,
    letterDy: 0.9,
    means: "an M assistant monogram: an AI glint lights in its valley",
    says: "The M settles gently as a crisp four-point spark turns into place inside its upper V valley and stays lit while hovered.",
    whyRung: "Matches assistant-monogram-g sibling class with a 20px-legible flat spark held cleanly on hover (L-14, L-47, L-59).",
  }),

  // 161. download-shield — sibling of shield-alert with compound exclamation path exploded into separate stem + dot
  "download-shield": exclamationStrike({
    stemLift: -1.5,
    dotRecoil: 0.95,
    stemOrigin: [12, 10.5],
    dotOrigin: [12, 16.5],
    compound: true,
    means: "a download security shield: it signals a security check",
    says: "The shield holds firm while the exploded exclamation stem rises, strikes down, and its dot recoils on its own spring.",
  }),

  // 165. source-app-artifact — self-contained sibling of source-app-doc (L-47)
  "source-app-artifact": sourceAppDocStory({
    means: "a source artifact document: its sparkle twinkles",
    says: "The document holds steady while its inner white sparkle turns 90 degrees with a crisp twinkle and the line sweeps across.",
    whyRung: "Matches source-app-doc sibling cleanly without cross-module delegation (L-47, L-56).",
  }),

  // 168. source-experiment — self-contained sibling of flask-conical (L-47)
  "source-experiment": flaskBubbleStory({
    means: "an experiment flask source: bubbles rise from the liquid",
    says: "The liquid meniscus ripples softly as three bubbles rise from the liquid line up through the neck and linger on hover.",
    whyRung: "Matches flask-conical sibling cleanly without cross-module delegation (L-09, L-14, L-47).",
  }),

  // 172. star-filled — self-contained sibling of star with pure-flat diagonal mask glint sweep + 5 radial valley ticks (L-47, L-56)
  "star-filled": starTwinkleStory({
    filled: true,
    means: "a filled star: it sparkles with a flat glint sweep and valley ticks",
    says: "The filled star turns 72 degrees onto its five-fold symmetry as a pure-flat diagonal glint sweeps its face and five valley ticks flash.",
    whyRung: "Uses a pure-flat SVG mask glint cut plus radial valley ticks to sparkle without gradients or glows (L-47, L-56, L-59).",
  }),
};
