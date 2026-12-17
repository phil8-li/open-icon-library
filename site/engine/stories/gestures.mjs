/** Open Icon Library stories — category: gestures (10 icons). */
/**
 * Authored icon animation stories for all 175 glyphs in @phil8-li/open-icon-library.
 * Built strictly on the icon-animation skill (Story -> Clarity -> Delight; 3-rung ladder: Act, Add marks, Draw).
 */

import {
  EASES,
  addClipPath,
  addExtra,
  addMask,
  breathe,
  explodePath,
  keys,
  lerp,
  shapeContainer,
  swing,
  wrapPart,
  wrapWhole,
} from "../story-builders.mjs";

/**
 * Generates a concentric pure-flat inner heart path around (12, 12.4) at radius factor `s`
 * purely by coordinate interpolation — zero CSS/SVG scaling transforms (L-33).
 */
function concentricHeartD(s) {
  const f = (n) => n.toFixed(3);
  const cx = 12;
  const cy = 12.4;
  return (
    `M${f(cx - 10 * s)} ${f(cy - 2.9 * s)}` +
    `a${f(5.5 * s)} ${f(5.5 * s)} 0 0 1 ${f(9.591 * s)} ${f(-3.676 * s)}` +
    `a${f(0.56 * s)} ${f(0.56 * s)} 0 0 0 ${f(0.818 * s)} 0` +
    `A${f(5.49 * s)} ${f(5.49 * s)} 0 0 1 ${f(cx + 10 * s)} ${f(cy - 2.9 * s)}` +
    `c0 ${f(2.29 * s)} ${f(-1.5 * s)} ${f(4 * s)} ${f(-3 * s)} ${f(5.5 * s)}` +
    `l${f(-5.492 * s)} ${f(5.313 * s)}` +
    `a${f(2 * s)} ${f(2 * s)} 0 0 1 ${f(-3 * s)} ${f(0.019 * s)}` +
    `L${f(cx - 7 * s)} ${f(cy + 2.6 * s)}` +
    `c${f(-1.5 * s)} ${f(-1.5 * s)} ${f(-3 * s)} ${f(-3.2 * s)} ${f(-3 * s)} ${f(-5.5 * s)}Z`
  );
}

export const STORIES = {
  // 13. bot (antenna catches a ping -> eyes glance toward it with calm Ma hold + subtle smile response)
  bot: {
    rung: 1,
    motionClass: "gestures",
    means: "a robot: its antenna catches a ping and it perks up attentively",
    says: "The chassis holds steady while the antenna sways from its base, the eyes glance toward the ping with a brief attentive hold, and the mouth curves warmly before settling.",
    whyRung: "Coupled sub-parts (antenna, eyes, mouth) act out one unified waking response on a held head frame.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const subpaths = explodePath(path);
      const antenna = wrapPart(subpaths[0], [12, 6]);
      const mouth = subpaths[3];
      const eyes = wrapPart([...svg.querySelectorAll("circle")], [12, 11.5]);

      // Antenna catches the ping first on a damped spring from its mount at (12, 6)
      ctx.track(antenna, { rotate: swing({ peak: 22, period: 250, decay: 0.44, cycles: 2.5 }) }, 780);

      // Eyes follow 50ms later, glancing toward the ping and breathing at the attentive beat (L-52, L-61)
      ctx.track(
        eyes,
        {
          x: breathe(1.8, { at: 50, out: 170, hold: 200, back: 280, outEase: "out", backEase: "inOut" }),
          y: breathe(-0.5, { at: 50, out: 170, hold: 200, back: 280, outEase: "out", backEase: "inOut" }),
        },
        780
      );

      // Mouth subtly curves into a friendly response in sync with the attentive glance
      if (mouth) {
        const smileCurve = breathe(1, { at: 70, out: 160, hold: 200, back: 260, outEase: "out", backEase: "inOut" });
        ctx.morph({
          duration: 780,
          onUpdate(_u, ms) {
            const s = smileCurve(ms);
            const endY = 17 - 0.25 * s;
            const ctrlY = 17 + 1.35 * s;
            mouth.setAttribute("d", `M9 ${endY.toFixed(2)} Q12 ${ctrlY.toFixed(2)} 15 ${endY.toFixed(2)}`);
          },
        });
      }
    },
  },

  // 46. eye (pure-flat anatomical curved eyelid blink with live SVG <mask> pupil occlusion)
  eye: {
    rung: 1,
    motionClass: "gestures",
    means: "an eye: its upper eyelid blinks naturally over the pupil",
    says: "The upper lid sweeps down over the masked pupil to meet the lower lid on a gently curved closed arc, holds briefly, and reopens smoothly at constant stroke weight.",
    whyRung: "Real eyelid morphing plus a flat <mask> aperture occludes the pupil cleanly with constant 2px ink (L-33, L-59, L-61).",
    holds: false,
    duration: 560,
    animate(svg, ctx) {
      const outline = svg.querySelector("path");
      const pupil = svg.querySelector("circle");
      if (!outline || !pupil) return;

      const { id: maskId, mask } = addMask(svg, { baseFill: "black" });
      const maskAperture = addExtra(mask, "path", {
        d: outline.getAttribute("d"),
        fill: "white",
        stroke: "none",
      });
      pupil.setAttribute("mask", `url(#${maskId})`);

      ctx.morph({
        duration: 560,
        onUpdate(_u, ms) {
          // Natural human blink: crisp 120ms close, brief 65ms closed beat (not a "hide" hold), smooth 290ms reopen
          let close = 0;
          if (ms < 120) close = EASES.inOut(ms / 120);
          else if (ms < 185) close = 1;
          else if (ms < 475) close = 1 - EASES.out((ms - 185) / 290);

          // Upper lid sweeps down 2:1 vs lower lid to meet on a natural curved closed-eyelid arc (y=14.4 apex)
          const uy1 = lerp(7.0, 13.4, close);
          const uy2 = lerp(4.5, 14.4, close);
          const ly1 = lerp(17.0, 13.4, close);
          const ly2 = lerp(19.5, 14.4, close);

          const d =
            `M2 12 C4 ${uy1.toFixed(2)} 7.3 ${uy2.toFixed(2)} 12 ${uy2.toFixed(2)} ` +
            `C16.7 ${uy2.toFixed(2)} 20 ${uy1.toFixed(2)} 22 12 ` +
            `C20 ${ly1.toFixed(2)} 16.7 ${ly2.toFixed(2)} 12 ${ly2.toFixed(2)} ` +
            `C7.3 ${ly2.toFixed(2)} 4 ${ly1.toFixed(2)} 2 12 Z`;

          outline.setAttribute("d", d);
          maskAperture.setAttribute("d", d);
          // Fade mask fill out in final 6% of closure so zero antialias hairline peeks behind the 2px closed lid
          const maskOp = close > 0.92 ? Math.max(0, 1 - (close - 0.92) / 0.06) : 1;
          maskAperture.setAttribute("fill-opacity", maskOp.toFixed(3));
          pupil.setAttribute("cy", (12 + 0.45 * close).toFixed(2));
        },
      });
    },
  },

  // 52. flag (traveling cubic S-wave breeze rippling left-to-right on a rigid flagpole)
  flag: {
    rung: 1,
    motionClass: "gestures",
    means: "a flag: a breeze ripples across the pennant cloth",
    says: "The flagpole holds rigid while a traveling S-wave glides from the hoist out to the swallowtail tips and settles flat.",
    whyRung: "Phase-lagged cubic cloth curves on a held pole show real wind physics at constant stroke weight.",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      orig.style.opacity = "0";
      addExtra(svg, "path", { d: "M4 22V3", fill: "none", stroke: "currentColor" });
      const cloth = addExtra(svg, "path", { d: "M4 3C9.5 3 15 3 20 3L17 8L20 13C15 13 9.5 13 4 13", fill: "none", stroke: "currentColor" });

      ctx.morph({
        duration: 840,
        onUpdate(_u, ms) {
          // Immediate gust onset, sustained breeze across the middle, calm settle to exact flat rest
          let env = 0;
          if (ms < 140) env = EASES.out(ms / 140);
          else if (ms < 540) env = 1;
          else if (ms < 800) env = 1 - EASES.inOut((ms - 540) / 260);

          const w = (ms / 800) * Math.PI * 3.6;
          const y1 = 1.3 * env * Math.sin(w);
          const y2 = 1.65 * env * Math.sin(w - 1.25);
          const yNotch = 1.6 * env * Math.sin(w - 1.75);
          const yTip = 1.85 * env * Math.sin(w - 2.25);
          const xPull = -0.5 * env * (0.5 + 0.5 * Math.cos(2 * (w - 1.5)));

          const tipX = (20 + xPull).toFixed(2);
          const notchX = (17 + xPull * 0.7).toFixed(2);

          cloth.setAttribute(
            "d",
            `M4 3 C9.5 ${(3 + y1).toFixed(2)} 15 ${(3 + y2).toFixed(2)} ${tipX} ${(3 + yTip).toFixed(2)} ` +
              `L${notchX} ${(8 + yNotch).toFixed(2)} L${tipX} ${(13 + yTip).toFixed(2)} ` +
              `C15 ${(13 + y2).toFixed(2)} 9.5 ${(13 + y1).toFixed(2)} 4 13`
          );
        },
      });
    },
  },

  // 63. hand (natural wrist-pivoted hello wave with organic turnaround dwells — L-42)
  hand: {
    rung: 1,
    motionClass: "gestures",
    means: "an open hand: it waves hello from the wrist",
    says: "The hand lifts slightly and performs two warm, natural side-to-side wave strokes from the wrist heel before settling upright.",
    whyRung: "A real human wave pivots from the wrist with cosine turnarounds at each apex rather than a stiff pendulum (L-42).",
    holds: false,
    duration: 880,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [13.5, 21.5]);
      ctx.track(
        whole,
        {
          rotate: keys(
            [
              [0, 0],
              [160, 15],
              [210, 15],
              [400, -14],
              [450, -14],
              [630, 11],
              [670, 11],
              [840, 0],
              [880, 0],
            ],
            "inOut"
          ),
          x: keys(
            [
              [0, 0],
              [160, -0.6],
              [210, -0.6],
              [400, 0.5],
              [450, 0.5],
              [630, -0.4],
              [670, -0.4],
              [840, 0],
              [880, 0],
            ],
            "inOut"
          ),
          y: keys(
            [
              [0, 0],
              [180, -0.7],
              [650, -0.4],
              [840, 0],
              [880, 0],
            ],
            "inOut"
          ),
        },
        880
      );
    },
  },

  // 64. heart (authentic pure-flat concentric inner lub-dub heartbeat — zero scaling!)
  heart: {
    rung: 2,
    motionClass: "gestures",
    means: "a heart: it beats with a warm lub-dub pulse",
    says: "The outer heart outline holds rock-steady at constant stroke weight while a concentric flat inner core pulses radially outward in a two-beat heartbeat.",
    whyRung: "Scaling a stroked heart distorts stroke weight (L-33); a coordinate-morphed concentric inner heart core conveys a real lub-dub pulse in pure flat ink (L-59, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const clipId = addClipPath(svg, path.getAttribute("d"));
      const fillHeart = addExtra(svg, "path", {
        d: concentricHeartD(0.05),
        fill: "currentColor",
        "fill-opacity": "0",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      // Keep the constant-weight 2px outer ink stroke crisply on top of the inner pulse
      svg.insertBefore(fillHeart, path);

      ctx.morph({
        duration: 820,
        onUpdate(_u, ms) {
          // Authentic two-beat cardiac rhythm: Lub (0..160) -> dip (160..260) -> Dub (260..420) -> warm Ma hold (420..540) -> release (540..790)
          let s = 0;
          let op = 0;
          if (ms < 160) {
            const k = EASES.out(ms / 160);
            s = lerp(0, 0.74, k);
            op = lerp(0, 0.36, k);
          } else if (ms < 260) {
            const k = EASES.inOut((ms - 160) / 100);
            s = lerp(0.74, 0.4, k);
            op = lerp(0.36, 0.2, k);
          } else if (ms < 420) {
            const k = EASES.out((ms - 260) / 160);
            s = lerp(0.4, 0.94, k);
            op = lerp(0.2, 0.46, k);
          } else if (ms < 540) {
            s = 0.94;
            op = 0.46;
          } else if (ms < 790) {
            const k = EASES.inOut((ms - 540) / 250);
            s = lerp(0.94, 0, k);
            op = lerp(0.46, 0, k);
          }

          if (s <= 0.02) {
            fillHeart.setAttribute("fill-opacity", "0");
          } else {
            fillHeart.setAttribute("d", concentricHeartD(s));
            fillHeart.setAttribute("fill-opacity", op.toFixed(3));
          }
        },
      });
    },
  },

  // 91. music-2 (beamed eighth notes play an articulated 1-2 syncopated beat, beam tilting live!)
  "music-2": {
    rung: 1,
    motionClass: "gestures",
    means: "beamed eighth notes: two notes play in rhythm",
    says: "The left note rises on beat one and tilts the connected beam, then the right note answers on beat two with a brief accented hold before both settle.",
    whyRung: "Exploiting the real two-notehead and beam anatomy shows rhythm far more truthfully than a rigid whole-glyph tilt (L-52, L-59).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const beam = svg.querySelector("path");
      const notes = [...svg.querySelectorAll("circle")];
      if (!beam || notes.length < 2) return;
      const [note1, note2] = notes;

      const dy1Track = breathe(-2.0, { at: 0, out: 170, hold: 90, back: 280, outEase: "out", backEase: "inOut" });
      const dy2Track = breathe(-1.7, { at: 150, out: 170, hold: 130, back: 280, outEase: "out", backEase: "inOut" });

      ctx.morph({
        duration: 780,
        onUpdate(_u, ms) {
          const dy1 = dy1Track(ms);
          const dy2 = dy2Track(ms);
          note1.setAttribute("cy", (18 + dy1).toFixed(2));
          note2.setAttribute("cy", (16 + dy2).toFixed(2));
          beam.setAttribute(
            "d",
            `M8.5 ${(18 + dy1).toFixed(2)}V${(5 + dy1).toFixed(2)}L20.5 ${(3 + dy2).toFixed(2)}V${(16 + dy2).toFixed(2)}`
          );
        },
      });
    },
  },

  // 128. smile (pure-flat geometric wink morph + living asymmetric grin with calm Ma beat)
  smile: {
    rung: 1,
    motionClass: "gestures",
    means: "a smiling face: it gives a warm wink and grin",
    says: "The face frame and left eye hold steady while the right eye folds into a curved happy wink arc and the smile deepens asymmetrically before opening back to rest.",
    whyRung: "Morphing the wink arc and living smile curve in flat 2px ink avoids abrupt opacity swaps and keeps strokes constant (L-33, L-59, L-61).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const circles = [...svg.querySelectorAll("circle")];
      const rightEye = circles[2]; // cx=15.5, cy=9, r=1.2
      const mouth = svg.querySelector("path");
      if (!rightEye || !mouth) return;

      const winkArc = addExtra(svg, "path", {
        d: "M15.5 9 Q15.5 9 15.5 9",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        opacity: "0",
      });

      const winkTrack = breathe(1, { at: 0, out: 150, hold: 250, back: 240, outEase: "out", backEase: "inOut" });
      const grinTrack = breathe(1, { at: 35, out: 170, hold: 240, back: 255, outEase: "out", backEase: "inOut" });

      ctx.morph({
        duration: 760,
        onUpdate(_u, ms) {
          const w = winkTrack(ms);
          if (w < 0.04) {
            rightEye.style.opacity = "1";
            winkArc.style.opacity = "0";
          } else {
            const halfW = 1.7 * w;
            const endY = 9 + 0.45 * w;
            const ctrlY = 9 - 1.45 * w;
            winkArc.setAttribute(
              "d",
              `M${(15.5 - halfW).toFixed(2)} ${endY.toFixed(2)} Q15.5 ${ctrlY.toFixed(2)} ${(15.5 + halfW).toFixed(2)} ${endY.toFixed(2)}`
            );
            rightEye.style.opacity = w < 0.22 ? (1 - (w - 0.04) / 0.18).toFixed(2) : "0";
            winkArc.style.opacity = w < 0.18 ? ((w - 0.04) / 0.14).toFixed(2) : "1";
          }

          const s = grinTrack(ms);
          const lx = 8 - 0.35 * s;
          const ly = 14 - 0.25 * s;
          const rx = 16 + 0.65 * s;
          const ry = 14 - 0.65 * s;
          const by = 16 + 0.85 * s;
          mouth.setAttribute(
            "d",
            `M${lx.toFixed(2)} ${ly.toFixed(2)} C${lx.toFixed(2)} ${ly.toFixed(2)} ${(9.5 - 0.15 * s).toFixed(2)} ${by.toFixed(2)} 12 ${by.toFixed(2)} ` +
              `C${(14.5 + 0.3 * s).toFixed(2)} ${by.toFixed(2)} ${rx.toFixed(2)} ${ry.toFixed(2)} ${rx.toFixed(2)} ${ry.toFixed(2)}`
          );
        },
      });
    },
  },

  // 141-142. thumbs-down & thumbs-up (crisp wrist pivots, mirror opposites, zero wind-up L-43, fast reset L-53)
  "thumbs-down": {
    rung: 1,
    motionClass: "gestures",
    means: "a thumbs-down gesture: hand pivots decisively downward",
    says: "The intact hand pivots smoothly downward from its wrist with no upward wind-up, holds the downward beat, and resets cleanly in half the time.",
    whyRung: "Mirror opposite of thumbs-up: starts immediately downward (L-43), holds the beat (L-61), and resets twice as fast (L-53) while keeping the cuff seam intact (L-33).",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [18, 7]);
      ctx.track(
        whole,
        {
          rotate: breathe(-14, { out: 340, hold: 160, back: 170, outEase: "soft", backEase: "inOut" }),
        },
        700
      );
    },
  },

  "thumbs-up": {
    rung: 1,
    motionClass: "gestures",
    means: "a thumbs-up gesture: hand pivots decisively upward",
    says: "The intact hand pivots smoothly upward from its wrist with no downward wind-up, holds the upward beat, and resets cleanly in half the time.",
    whyRung: "Starts immediately upward from the wrist (L-43), holds the approval beat (L-61), and resets twice as fast (L-53) with the cuff seam intact (L-33).",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [6, 17]);
      ctx.track(
        whole,
        {
          rotate: breathe(-14, { out: 340, hold: 160, back: 170, outEase: "soft", backEase: "inOut" }),
        },
        700
      );
    },
  },

  // 149. users (teammates gather together with live pure-flat <mask> shoulder occlusion)
  users: {
    rung: 1,
    motionClass: "gestures",
    means: "a group of users: teammates gather closer together",
    says: "The front person shifts gently inward while the companion steps smoothly in behind their masked silhouette, holds at the gathered beat, and eases back to rest.",
    whyRung: "Two independent people move together using a live flat <mask> so the back shoulder tucks cleanly behind the front person with zero stroke clash or edge clipping (L-33, L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      if (kids.length < 4) return;

      const frontUser = wrapPart([kids[0], kids[3]], [9, 14]);
      const backUser = wrapPart([kids[1], kids[2]], [19, 14]);

      // Untransformed stationary mask host in root viewBox coordinates so the mask does NOT inherit
      // backUser's own translation (fixes P2.5 coordinate-space bug).
      const { id: maskId, mask } = addMask(svg, { baseFill: "white" });
      const maskFrontG = addExtra(mask, "g", {});
      addExtra(maskFrontG, "circle", { cx: "9", cy: "7", r: "5.3", fill: "black", stroke: "none" });
      addExtra(maskFrontG, "path", {
        d: "M16 22V19a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V22Z",
        fill: "black",
        stroke: "black",
        "stroke-width": "2.4",
        "stroke-linejoin": "round",
      });
      const backMaskHost = document.createElementNS("http://www.w3.org/2000/svg", "g");
      backMaskHost.dataset.fxPart = "true";
      backMaskHost.setAttribute("mask", `url(#${maskId})`);
      backUser.parentNode.insertBefore(backMaskHost, backUser);
      backMaskHost.appendChild(backUser);

      const frontX = breathe(0.85, { at: 0, out: 210, hold: 190, back: 280, outEase: "out", backEase: "inOut" });
      const backX = breathe(-1.85, { at: 45, out: 210, hold: 190, back: 280, outEase: "out", backEase: "inOut" });
      const backY = breathe(-0.55, { at: 45, out: 170, hold: 190, back: 260, outEase: "out", backEase: "inOut" });

      ctx.morph({
        duration: 780,
        onUpdate(_u, ms) {
          const fx = frontX(ms);
          const bx = backX(ms);
          const by = backY(ms);
          frontUser.setAttribute("transform", `translate(${fx.toFixed(2)} 0)`);
          maskFrontG.setAttribute("transform", `translate(${fx.toFixed(2)} 0)`);
          backUser.setAttribute("transform", `translate(${bx.toFixed(2)} ${by.toFixed(2)})`);
        },
      });
    },
  },
};
