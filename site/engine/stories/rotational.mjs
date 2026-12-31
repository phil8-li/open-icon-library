/** Open Icon Library stories — category: rotational (18 icons). */
/**
 * Authored icon animation stories for the rotational & celestial category in @phil8-li/open-icon-library.
 * Pure-flat monochrome ink standard (currentColor only; zero glows, gradients, 3D shading, or stroke scaling).
 * Built on icon-animation-skill (Story -> Clarity -> Delight; L-59..L-62: Rich Simplicity, Threshold Morph, Ma).
 */

import {
  EASES,
  SPRINGS,
  addClipPath,
  addExtra,
  addMask,
  breathe,
  calmTurn,
  explodePath,
  keys,
  lerp,
  lunge,
  settle,
  shapeContainer,
  swing,
  wrapPart,
  wrapWhole,
} from "../story-builders.mjs";

const f2 = (n) => n.toFixed(2);
const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);

/** Shared helper for circular arrows (refresh-cw / rotate-ccw) with smooth 360° spring lock and subtle tail chase. */
function circularArrowSweep({ dir, means, says, whyRung }) {
  const duration = 820;
  return {
    rung: 1,
    motionClass: "rotational",
    means,
    says,
    whyRung,
    holds: false,
    duration,
    animate(svg, ctx) {
      // One calm revolution in the arrowhead's direction: cruise then decelerate onto exact rest
      // (≈6°/10 ms peak; the old spring spin hit 14°/10 ms and its chasing-tail gap read as a break).
      const c = shapeContainer(svg);
      const head = [...c.children].filter((el) => el.tagName.toLowerCase() === "path")[1];
      const whole = wrapWhole(svg, [12, 12]);
      const turn = calmTurn(dir * 360, 780, 0);
      ctx.track(whole, { rotate: turn }, duration);
      // The head's long wing tip sits 11.7u from the centre, so a full turn sweeps its cap past the
      // viewBox corners. Retract that wing tip 1.5u toward its corner during the first ~30° and
      // restore it over the last ~20° (no scaling, rest geometry untouched at both ends).
      const m = head && (head.getAttribute("d") || "").match(/^M\s*([\d.]+)[\s,]+([\d.]+)(.*)$/);
      if (m) {
        const [x0, y0, rest] = [Number(m[1]), Number(m[2]), m[3]];
        ctx.morph({
          duration,
          onUpdate(_u, ms) {
            const deg = Math.abs(turn(ms));
            const k = deg <= 0 ? 0 : deg < 30 ? deg / 30 : deg > 340 ? Math.max(0, (360 - deg) / 20) : 1;
            const inward = 1.5 * EASES.inOut(k);
            head.setAttribute("d", k > 0 ? `M${x0} ${(y0 + inward).toFixed(2)}${rest.replace(/^\s*v\s*([\d.]+)/, (_s, v) => `v${(Number(v) - inward).toFixed(2)}`)}` : m[0]);
          },
        });
      }
    },
  };
}

/** Shared helper for symmetric '+' arms that turn 90° on a brisk spring with pure-flat radial arm breath (zero scale). */
function animatePlusArms(ctx, { hBar, vBar, cx, cy, baseHalf, peakDelta, peakDeltaV = peakDelta, duration = 680 }) {
  // "Add" = the cross grows: the horizontal arm reaches out first, the vertical answers 45 ms later,
  // both breathe at the larger cross and settle home. The silhouette is a plus in EVERY frame
  // (a 90° turn passes through a × at 45°, which reads as "close").
  const reach = (at, delta) =>
    lunge(delta, { at, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.firm, backWithin: 300 });
  const hTrack = reach(0, peakDelta);
  const vTrack = reach(45, peakDeltaV);
  ctx.morph({
    duration,
    onUpdate(_u, ms) {
      const h = baseHalf + hTrack(ms);
      const v = baseHalf + vTrack(ms);
      hBar.setAttribute("d", `M${(cx - h).toFixed(2)} ${cy}H${(cx + h).toFixed(2)}`);
      vBar.setAttribute("d", `M${cx} ${(cy - v).toFixed(2)}V${(cy + v).toFixed(2)}`);
    },
  });
}

export const STORIES = {
  ...{
  // 27. circle-help (lifebuoy — 4-fold symmetric 90° turn with gentle buoyant water swell)
  "circle-help": {
    rung: 1,
    motionClass: "rotational",
    means: "a lifebuoy: it floats on water and turns calmly",
    says: "The lifebuoy turns 90 degrees clockwise onto its exact 4-fold silhouette while floating on a gentle water swell.",
    whyRung: "Its four rope straps rotate cleanly onto 4-fold symmetry while a gentle vertical swell expresses buoyancy.",
    holds: false,
    duration: 860,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // Outer ring (0) and inner ring (5) stay concentric; 4 diagonal straps (1..4) turn 90°
      const straps = wrapPart(kids.slice(1, 5), [12, 12]);
      const whole = wrapWhole(svg, [12, 12]);
      ctx.track(
        straps,
        { rotate: settle(90, { from: 0, spring: { freq: 1.55, zeta: 0.78 }, within: 820 }) },
        860
      );
      ctx.track(
        whole,
        { y: swing({ peak: 0.75, period: 520, decay: 0.45, cycles: 1.5 }) },
        860
      );
    },
  },
  },

  ...{
  // 32. clock (independent minute & hour hands turning clockwise at coupled 2:1 horological ratio)
  clock: {
    rung: 1,
    motionClass: "rotational",
    means: "a clock: its minute and hour hands sweep forward in time",
    says: "The dial holds while the minute hand runs one full hour and lands on twelve; on that beat the hour hand steps one hour forward, 30 degrees, and drops back into place.",
    whyRung: "The two hands of a clock are geared: the minute hand drives a whole turn onto its own rest, and the hour hand answers with one hour's step.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const handsPath = svg.querySelector("path");
      if (!handsPath) return;
      handsPath.style.opacity = "0";
      const hourEl = addExtra(svg, "path", { d: "M12 12l4 2.5", fill: "none", stroke: "currentColor" });
      const minuteEl = addExtra(svg, "path", { d: "M12 12V6", fill: "none", stroke: "currentColor" });
      const hour = wrapPart(hourEl, [12, 12]);
      const minute = wrapPart(minuteEl, [12, 12]);
      ctx.track(minute, { rotate: keys([[0, 0], [600, 360]], "soft") }, 780);
      ctx.track(hour, { rotate: keys([[0, 0], [470, 0], [570, 30], [610, 30], [750, 0]], "inOut") }, 780);
    },
  },
  },

  ...{
  // 35. compass (magnetic needle swings to True North, locks calmly, and settles back to NE)
  compass: {
    rung: 1,
    motionClass: "rotational",
    means: "a compass: its magnetic needle seeks and locks onto True North",
    says: "The bezel holds while the needle swings to twelve o'clock with one damped overshoot, locks on North for a beat, and swings back.",
    whyRung: "A real compass needle seeks True North (-45° from resting NE) with an underdamped magnetic lock before it is released.",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const needle = wrapPart(c.children[1], [12, 12]);
      const seekNorth = settle(-45, { from: 0, at: 0, spring: { freq: 3.4, zeta: 0.42 }, within: 370 });
      const returnRest = settle(0, { from: -45, at: 450, spring: { freq: 3, zeta: 0.6 }, within: 330 });
      ctx.track(needle, { rotate: (ms) => (ms < 370 ? seekNorth(ms) : ms < 450 ? -45 : returnRest(ms)) }, 800);
    },
  },
  },

  ...{
  // 56. folder-plus (folder holds whole; inner '+' grows arm by arm)
  "folder-plus": {
    rung: 1,
    motionClass: "rotational",
    means: "a new-folder icon: its plus grows to add a folder",
    says: "The plus spreads its arms and sinks into the folder, and the folder settles under the new weight 35 ms later before both come back up.",
    whyRung: "Adding to a container is felt by the container: the plus drives, the folder answers as one rigid part. The arms grow by their endpoints, so it is a plus in every frame.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const [folderEl, plusEl] = [...svg.querySelectorAll("path")];
      if (!folderEl || !plusEl) return;
      const [vBar, hBar] = explodePath(plusEl);
      if (!vBar || !hBar) return;
      const folder = wrapPart(folderEl, [12, 12]);
      const plus = wrapPart([vBar, hBar], [12, 13.5]);
      // The upright arm grows only 0.3u: the folder's top edge is 1u away.
      animatePlusArms(ctx, { hBar, vBar, cx: 12, cy: 13.5, baseHalf: 3.5, peakDelta: 1.5, peakDeltaV: 0.3, duration: 680 });
      ctx.track(plus, { y: keys([[0, 0], [140, 1.1], [230, 1.1], [430, 0]], "inOut") }, 680);
      ctx.track(folder, { y: keys([[0, 0], [35, 0], [175, 0.5], [245, 0.5], [480, 0]], "inOut") }, 680);
    },
  },
  },

  ...{
  // 61. globe (3 spherically-projected flat meridians rotate continuously eastward inside clipped sphere)
  globe: {
    rung: 1,
    motionClass: "rotational",
    means: "a globe: Earth turns continuously eastward around its axis",
    says: "The outer sphere and equator hold while longitude meridians emerge from the west limb, sweep eastward, and recede onto the east limb.",
    whyRung: "Three spherically projected longitude curves rotate seamlessly across a clipped sphere without pinching.",
    holds: false,
    duration: 920,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const [, origMeridian] = explodePath(path);
      if (!origMeridian) return;
      origMeridian.style.opacity = "0";

      const clipId = addClipPath(svg, "M2.4 12a9.6 9.6 0 1 0 19.2 0a9.6 9.6 0 1 0-19.2 0Z");
      const mGroup = addExtra(svg, "g", { "clip-path": `url(#${clipId})` });
      const mkMeridian = () =>
        addExtra(mGroup, "path", { fill: "none", stroke: "currentColor" });
      const mWest = mkMeridian();
      const mMid = mkMeridian();
      const mEast = mkMeridian();

      // Exact spherical projection: c_max = (4/3) * R = 12.667 gives resting c = ±5 at phi = ±23.25°
      const C_MAX = 12.667;
      const PHI0 = Math.asin(5 / C_MAX);
      const HALF_PI = Math.PI / 2;
      const arcD = (c) =>
        `M12 2.5C${(12 + c).toFixed(2)} 7.5 ${(12 + c).toFixed(2)} 16.5 12 21.5`;

      const update = (u) => {
        const p = EASES.inOut(u);
        const cWest = C_MAX * Math.sin(lerp(-HALF_PI, -PHI0, p));
        const cMid = C_MAX * Math.sin(lerp(-PHI0, PHI0, p));
        const cEast = C_MAX * Math.sin(lerp(PHI0, HALF_PI, p));

        mWest.setAttribute("d", arcD(cWest));
        mMid.setAttribute("d", arcD(cMid));
        mEast.setAttribute("d", arcD(cEast));

        // Smooth limb fade right at the outer circle horizon so zero pixel pop occurs
        mWest.style.opacity = p < 0.12 ? String((p / 0.12).toFixed(2)) : "1";
        mMid.style.opacity = "1";
        mEast.style.opacity = p > 0.88 ? String(((1 - p) / 0.12).toFixed(2)) : "1";
      };

      update(0);
      ctx.morph({ duration: 900, onUpdate: update });
    },
  },
  },

  ...{
  // 65. history (the arrow steps back counter-clockwise while the minute hand rewinds a full turn)
  history: {
    rung: 1,
    motionClass: "rotational",
    means: "a history clock: time rewinds counter-clockwise",
    says: "The circular arrow steps back counter-clockwise with a calm breath while the minute hand rewinds one full turn and the hour hand eases back an hour.",
    whyRung: "Rewinding the clock hands is the meaning; the arrow's short counter-clockwise step names the direction without spinning the whole glyph.",
    holds: false,
    duration: 900,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [arc, head, handsPath] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!arc || !head || !handsPath) return;
      const outer = wrapPart([arc, head], [12, 12]);
      // Split the hands at the clock centre, reading both tips from the glyph's own path.
      const L = handsPath.getTotalLength();
      const a = handsPath.getPointAtLength(0);
      const b = handsPath.getPointAtLength(L);
      const [minTip, hourTip] = Math.hypot(a.x - 12, a.y - 12) >= Math.hypot(b.x - 12, b.y - 12) ? [a, b] : [b, a];
      handsPath.style.opacity = "0";
      const minuteEl = addExtra(c, "path", { d: `M12 12L${f2(minTip.x)} ${f2(minTip.y)}`, fill: "none", stroke: "currentColor" });
      const hourEl = addExtra(c, "path", { d: `M12 12L${f2(hourTip.x)} ${f2(hourTip.y)}`, fill: "none", stroke: "currentColor" });
      const minute = wrapPart(minuteEl, [12, 12]);
      const hour = wrapPart(hourEl, [12, 12]);
      ctx.track(minute, { rotate: calmTurn(-360, 820, 0) }, 900);
      ctx.track(hour, { rotate: breathe(-30, { out: 300, hold: 120, back: 380, outEase: "out", backEase: "inOut" }) }, 900);
      // -24° keeps the arrowhead's corner cap inside the viewBox (it sits 11.7u from the centre).
      ctx.track(outer, { rotate: lunge(-24, { anticipate: 0, out: 200, hold: 160, ease: "out", spring: SPRINGS.soft, backWithin: 420 }) }, 900);
    },
  },
  },

  ...{
  // 70. invite-person (plus grows arm by arm; person leans warmly toward the invitation)
  "invite-person": {
    rung: 1,
    motionClass: "rotational",
    means: "an invite-person action: the plus grows and the person welcomes a new member",
    says: "The plus badge reaches outward arm by arm while the person leans warmly toward it and settles back.",
    whyRung: "Coupled 2-body action (L-52): the plus initiates the invite and the person answers with a gentle welcoming tilt.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // kids: 0=shoulders, 1=head, 2=plus vertical (M19 16v6), 3=plus horizontal (M22 19h-6)
      const person = wrapPart([kids[0], kids[1]], [10, 21]);
      const vBar = kids[2];
      const hBar = kids[3];
      if (!vBar || !hBar) return;

      animatePlusArms(ctx, { hBar, vBar, cx: 19, cy: 19, baseHalf: 3, peakDelta: 0.45, duration: 680 });
      ctx.track(
        person,
        {
          rotate: breathe(5.5, {
            at: 60,
            out: 190,
            hold: 130,
            back: 300,
            outEase: "out",
            backEase: "inOut",
          }),
        },
        720
      );
    },
  },
  },

  ...{
  // 78. loader-circle (calm full 360° clockwise spin with graceful trailing-arc breath — L-40)
  "loader-circle": {
    rung: 1,
    motionClass: "rotational",
    means: "a loading ring: it spins smoothly clockwise in an orbital loop",
    says: "The open ring turns a calm 360 degrees clockwise while its trailing arc smoothly tucks and expands back to rest.",
    whyRung: "Rotation with gentle arc breathing reads unmistakably as a living spinner while preserving >=84% silhouette (L-40).",
    holds: false,
    duration: 900,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const arc = c.children[0];
      const whole = wrapWhole(svg, [12, 12]);
      ctx.track(whole, { rotate: calmTurn(360, 860, 0) }, 900);

      const L = arc && typeof arc.getTotalLength === "function" ? arc.getTotalLength() : 0;
      if (L > 0) {
        const tuckCurve = breathe(0.16 * L, {
          at: 0,
          out: 240,
          hold: 180,
          back: 380,
          outEase: "out",
          backEase: "inOut",
        });
        arc.style.strokeDasharray = `${L.toFixed(2)} ${(L + 4).toFixed(2)}`;
        ctx.morph({
          duration: 880,
          onUpdate(u, ms) {
            const tuck = u >= 0.96 ? 0 : tuckCurve(ms);
            arc.style.strokeDashoffset = tuck > 0.01 ? `${(-tuck).toFixed(2)}` : "0";
            if (u >= 1) {
              arc.style.strokeDasharray = "";
              arc.style.strokeDashoffset = "";
            }
          },
        });
      }
    },
  },
  },

  ...{
  // 89. moon (CROWN JEWEL — pure-flat partial eclipse shadow glide + quiet flat star glint)
  moon: {
    rung: 2,
    motionClass: "rotational",
    means: "a crescent moon: an eclipse shadow glides softly across its lunar arc",
    says: "A pure-flat occluding circle glides smoothly across the crescent to cast a clean partial eclipse, pauses with a quiet flat star glint, and clears back to rest.",
    whyRung: "Pure-flat mask occlusion (L-59, L-61) uses the moon's own circular geometry to tell an unmistakable lunar eclipse story.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const moonPath = c.children[0];
      if (!moonPath) return;
      const moonD = moonPath.getAttribute("d") || "";

      // Pure-flat SVG mask in moonPath's local 0..24 coordinate space (inherited from c)
      const { id: maskId, mask } = addMask(svg, {
        x: -4,
        y: -4,
        width: 32,
        height: 32,
        baseFill: "white",
      });
      const occluder = addExtra(mask, "circle", {
        cx: "9.5",
        cy: "14.5",
        r: "12.2",
        fill: "black",
        stroke: "black", // without it the mask inherits currentColor: a grey rim on light, a larger umbra on dark
      });

      // Flat currentColor lunar umbra tucked beneath the full-weight crescent outline
      const shadowPath = addExtra(c, "path", {
        d: moonD,
        fill: "currentColor",
        stroke: "none",
        mask: `url(#${maskId})`,
      });
      c.insertBefore(shadowPath, moonPath);

      // Gentle celestial tilt carries both shadow and crescent outline together
      const moonGroup = wrapPart([shadowPath, moonPath], [12, 12]);
      ctx.track(
        moonGroup,
        {
          rotate: breathe(-7, {
            at: 0,
            out: 250,
            hold: 190,
            back: 330,
            outEase: "out",
            backEase: "inOut",
          }),
        },
        820
      );

      // Quiet pure-flat 4-point star glint in the crescent's upper-right sky niche (17.6, 6.4)
      const starH = addExtra(c, "path", {
        d: "M17.6 6.4H17.6",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        opacity: "0",
      });
      const starV = addExtra(c, "path", {
        d: "M17.6 6.4V6.4",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        opacity: "0",
      });

      const eclipseCurve = breathe(1, {
        at: 0,
        out: 250,
        hold: 190,
        back: 330,
        outEase: "out",
        backEase: "inOut",
      });
      const starCurve = breathe(1, {
        at: 130,
        out: 180,
        hold: 190,
        back: 230,
        outEase: "out",
        backEase: "inOut",
      });

      ctx.morph({
        duration: 800,
        onUpdate(u, ms) {
          const e = u >= 0.98 ? 0 : eclipseCurve(ms);
          // Glide occluder along 7:30 -> 1:30 axis from full cover (9.5, 14.5, r=12.2) to partial eclipse (16.4, 7.6, r=11.2)
          occluder.setAttribute("cx", lerp(9.5, 16.4, e).toFixed(2));
          occluder.setAttribute("cy", lerp(14.5, 7.6, e).toFixed(2));
          occluder.setAttribute("r", lerp(12.2, 11.2, e).toFixed(2));

          const s = u >= 0.96 ? 0 : starCurve(ms);
          const arm = 2 * s;
          if (arm < 0.08) {
            starH.setAttribute("opacity", "0");
            starV.setAttribute("opacity", "0");
          } else {
            starH.setAttribute("opacity", "1");
            starV.setAttribute("opacity", "1");
            starH.setAttribute("d", `M${(17.6 - arm).toFixed(2)} 6.4H${(17.6 + arm).toFixed(2)}`);
            starV.setAttribute("d", `M17.6 ${(6.4 - arm).toFixed(2)}V${(6.4 + arm).toFixed(2)}`);
          }
        },
      });
    },
  },
  },

  ...{
  // 109. plus (grow-to-add: arms reach outward in sequence; a plus in every frame)
  plus: {
    rung: 1,
    motionClass: "rotational",
    means: "a plus: something is added",
    says: "The horizontal arm reaches outward, the vertical answers 45 ms later, both breathe at the larger cross and settle onto exact rest.",
    whyRung: "Adding is growth: the cross grows by moving its own endpoints, staying a plus in every frame (a quarter turn would pass through a ×).",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (!paths[0] || !paths[1]) return;
      // paths[0]: M5 12h14 (horizontal), paths[1]: M12 5v14 (vertical)
      // Half-length read from the glyph (8u on the Instagram-direction plus, 7u before).
      const half = paths[0].getTotalLength() / 2;
      animatePlusArms(ctx, { hBar: paths[0], vBar: paths[1], cx: 12, cy: 12, baseHalf: half, peakDelta: half > 7.5 ? 1.2 : 1.5, duration: 680 });
    },
  },
  },

  ...{
  redo: {
    rung: 1,
    motionClass: "rotational",
    means: "a redo arrow: advance one step again",
    says: "The open arrow ticks clockwise by one notch, holds there and springs back to its starting point.",
    whyRung: "The arc and head advance together about the arc's centre. A short step, not a full refresh turn.",
    holds: false,
    duration: 660,
    animate(svg, ctx) {
      const [arc, head] = shapeContainer(svg).querySelectorAll("path");
      if (!arc || !head) throw new Error("Expected a redo arc and arrowhead");
      const arrow = wrapPart([arc, head], [12, 12]);
      const rotate = keys([[0, 0], [220, 18], [340, 18], [540, -3], [660, 0]], "inOut");
      ctx.track(arrow, { rotate }, 660);
    },
  },
  },

  ...{
  // 114-115. refresh-cw & rotate-ccw (opposites turn opposite ways with subtle tail chase, L-40, L-47)
  "refresh-cw": circularArrowSweep({
    dir: 1,
    means: "a refresh arrow: it spins clockwise to reload",
    says: "The circular arrow makes one calm clockwise revolution, cruising then decelerating onto exact rest.",
    whyRung: "Rotation follows the arrowhead clockwise; one revolution lands on the glyph's own rest pose.",
  }),
  },

  ...{
  "rotate-ccw": circularArrowSweep({
    dir: -1,
    means: "a counter-clockwise arrow: it turns back to reset",
    says: "The circular arrow makes one calm counter-clockwise revolution onto exact rest — the exact mirror of refresh.",
    whyRung: "Exact counter-clockwise mirror of refresh-cw so opposites read as opposites.",
  }),
  },

  ...{
  // 120. settings (axle holds steady; the 8-tooth gear turns 90° = two teeth)
  settings: {
    rung: 1,
    motionClass: "rotational",
    means: "a gear: its toothed wheel turns smoothly around the axle",
    says: "The center axle holds while the toothed gear turns two teeth clockwise at calm speed and seats onto exact rest.",
    whyRung: "Two of the eight teeth (90°) land on the gear's own symmetry while the axle stays still.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const gearWheel = wrapPart(c.children[0], [12, 12]);
      ctx.track(gearWheel, { rotate: calmTurn(90, 740, 0) }, 780);
    },
  },
  },

  ...{
  // 129. smile-plus (top-right '+' grows arm by arm; smile deepens & eyes lift warmly)
  "smile-plus": {
    rung: 1,
    motionClass: "rotational",
    means: "an add-reaction face: its plus turns and the face brightens into a bigger smile",
    says: "The outer ring holds while the top-right plus reaches outward and the smile and eyes lift warmly in answer.",
    whyRung: "Coupled 2-body reaction (L-52): the plus triggers the reaction and the face responds joyfully at constant stroke weight.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      // parts: 0=outer face ring, 1=smile (M8 14s1.5 2 4 2 4-2 4-2), 2=plus H (M16 5h6), 3=plus V (M19 2v6)
      const smile = parts[1];
      const hBar = parts[2];
      const vBar = parts[3];
      const eyes = [...svg.querySelectorAll("circle")];
      if (!smile || !hBar || !vBar) return;

      animatePlusArms(ctx, { hBar, vBar, cx: 19, cy: 5, baseHalf: 3, peakDelta: 0.45, duration: 680 });

      const joy = breathe(1, {
        at: 60,
        out: 190,
        hold: 160,
        back: 280,
        outEase: "out",
        backEase: "inOut",
      });
      ctx.morph({
        duration: 700,
        onUpdate(u, ms) {
          const k = u >= 0.98 ? 0 : joy(ms);
          const sx = lerp(8, 7.6, k);
          const sy = lerp(14, 13.7, k);
          const c1x = lerp(1.5, 1.7, k);
          const c1y = lerp(2.0, 3.0, k);
          const dx = lerp(4.0, 4.4, k);
          smile.setAttribute(
            "d",
            `M${sx.toFixed(2)} ${sy.toFixed(2)}s${c1x.toFixed(2)} ${c1y.toFixed(2)} ${dx.toFixed(2)} ${c1y.toFixed(2)} ${dx.toFixed(2)} ${(-c1y).toFixed(2)} ${dx.toFixed(2)} ${(-c1y).toFixed(2)}`
          );
          const eyeY = lerp(9, 8.4, k).toFixed(2);
          for (const eye of eyes) eye.setAttribute("cy", eyeY);
        },
      });
    },
  },
  },

  ...{
  // 135. square-plus (frame holds; inner '+' grows arm by arm)
  "square-plus": {
    rung: 1,
    motionClass: "rotational",
    means: "a framed add button: the inner plus grows inside its square",
    says: "The plus reaches sideways and the side walls make room, then it reaches up and down and the top and bottom follow, before everything settles.",
    whyRung: "The plus needs space, so the frame gives it: walls answer arms 35 ms later, one axis after the other. Only edges move; the stroke stays 2u.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const box = svg.querySelector("rect");
      const bars = [...svg.querySelectorAll("path")];
      if (!box || bars.length < 2) return;
      // bars[0]: M8 12h8 (horizontal), bars[1]: M12 8v8 (vertical)
      animatePlusArms(ctx, { hBar: bars[0], vBar: bars[1], cx: 12, cy: 12, baseHalf: 4, peakDelta: 1.6, duration: 680 });
      const names = ["x", "y", "width", "height"];
      const rest = names.map((n) => box.getAttribute(n));
      const [x, y, w, h] = rest.map(Number);
      const push = (at) => keys([[0, 0], [at, 0], [at + 150, 0.4], [at + 220, 0.4], [at + 430, 0]], "inOut");
      const [px, py] = [push(35), push(80)];
      ctx.morph({
        duration: 680,
        onUpdate(_u, ms) {
          const [a, b] = [px(ms), py(ms)];
          const now = a < 1e-3 && b < 1e-3 ? rest : [x - a, y - b, w + 2 * a, h + 2 * b].map((v) => v.toFixed(3));
          names.forEach((n, i) => box.setAttribute(n, now[i]));
        },
      });
    },
  },
  },

  ...{
  // 137. sun (CROWN JEWEL — radiant pure-flat solar corona bloom + serene 45° symmetric ray turn with apex breath)
  sun: {
    rung: 1,
    motionClass: "rotational",
    means: "a sun: its rays bloom outward like a solar corona as they wheel calmly around the disc",
    says: "All eight rays radiate outward in a pure-flat corona bloom with a subtle cardinal-to-diagonal cadence, pause at the radiant apex, and turn 45 degrees onto exact 8-fold rest.",
    whyRung: "Pure-flat radial endpoint bloom (zero stroke scaling) plus 45° symmetric rotation with apex breath (L-59, L-61).",
    holds: false,
    duration: 940,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const disc = c.children[0];
      const rayEls = [...c.children].slice(1);
      if (!disc || rayEls.length !== 8) return;

      // Exact unit directions matching svg/sun.svg child order (1..8)
      const S = Math.SQRT1_2;
      const raySpecs = [
        { ux: 0, uy: -1, diag: false },  // 1: M12 2v2
        { ux: 0, uy: 1, diag: false },   // 2: M12 20v2
        { ux: -S, uy: -S, diag: true },  // 3: m4.93 4.93 1.41 1.41
        { ux: S, uy: S, diag: true },    // 4: m17.66 17.66 1.41 1.41
        { ux: -1, uy: 0, diag: false },  // 5: M2 12h2
        { ux: 1, uy: 0, diag: false },   // 6: M20 12h2
        { ux: -S, uy: S, diag: true },   // 7: m6.34 17.66-1.41 1.41
        { ux: S, uy: -S, diag: true },   // 8: m19.07 4.93-1.41 1.41
      ];

      const raysGroup = wrapPart(rayEls, [12, 12]);
      ctx.track(raysGroup, { rotate: calmTurn(45, 900, 0) }, 940);

      const cardinalBloom = breathe(1, {
        at: 0,
        out: 250,
        hold: 210,
        back: 400,
        outEase: "out",
        backEase: "inOut",
      });
      const diagonalBloom = breathe(1, {
        at: 40,
        out: 240,
        hold: 200,
        back: 380,
        outEase: "out",
        backEase: "inOut",
      });
      const discBreath = breathe(0.55, {
        at: 20,
        out: 250,
        hold: 200,
        back: 390,
        outEase: "out",
        backEase: "inOut",
      });

      ctx.morph({
        duration: 900,
        onUpdate(u, ms) {
          const bCard = u >= 0.96 ? 0 : cardinalBloom(ms);
          const bDiag = u >= 0.96 ? 0 : diagonalBloom(ms);
          const rDisc = 4 + (u >= 0.96 ? 0 : discBreath(ms));
          disc.setAttribute("r", rDisc.toFixed(2));

          for (let i = 0; i < rayEls.length; i++) {
            const { ux, uy, diag } = raySpecs[i];
            const b = diag ? bDiag : bCard;
            const rIn = lerp(8.0, 7.45, b);
            const rOut = lerp(10.0, 10.85, b);
            const x1 = (12 + ux * rIn).toFixed(2);
            const y1 = (12 + uy * rIn).toFixed(2);
            const x2 = (12 + ux * rOut).toFixed(2);
            const y2 = (12 + uy * rOut).toFixed(2);
            rayEls[i].setAttribute("d", `M${x1} ${y1}L${x2} ${y2}`);
          }
        },
      });
    },
  },
  },

  ...{
  // 140. theme-contrast (CROWN JEWEL — eclipse-inspired geometric half-disc sweep through midpoint threshold, holds: true)
  "theme-contrast": {
    rung: 1,
    motionClass: "rotational",
    means: "a theme switch: an eclipse terminator sweeps dark and light halves across the disc",
    says: "The outer ring holds steady while the dark hemisphere sweeps geometrically right-to-left through an eclipse midpoint threshold and holds inverted on hover.",
    whyRung: "Two-state switch morphs through shared circular geometry and a symmetric eclipse threshold instead of spinning or crossfading (L-60, L-61).",
    holds: true,
    duration: 500,
    animate(svg, ctx) {
      const halfDisc = svg.querySelector("path");
      if (!halfDisc) return;

      const update = (u) => {
        // Mirror-symmetric eclipse terminator sweep: right semicircle (u=0) -> eclipse midpoint (u=0.5) -> left semicircle (u=1)
        const leftP = EASES.inOut(clamp01(u / 0.58));
        const rightP = EASES.inOut(clamp01((u - 0.42) / 0.58));
        const rxL = 9 * leftP;
        const rxR = 9 * (1 - rightP);

        const segLeft =
          rxL < 0.02 ? "L12 21" : `A${rxL.toFixed(2)} 9 0 0 0 12 21`;
        const segRight =
          rxR < 0.02 ? "L12 3" : `A${rxR.toFixed(2)} 9 0 0 0 12 3`;
        halfDisc.setAttribute("d", `M12 3${segLeft}${segRight}Z`);
      };

      update(0);
      ctx.morph({ duration: 500, onUpdate: update });
    },
  },
  },
};
