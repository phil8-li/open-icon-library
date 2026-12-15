/** Open Icon Library stories — category: tools (15 icons). */
/**
 * Authored icon animation stories for the tools & media category in @phil8-li/open-icon-library.
 * Built strictly on the icon-animation skill (Story -> Clarity -> Delight; pure-flat monochrome ink,
 * zero stroke scaling, coupled 2-body springs, calm "Ma" beat holds — L-34, L-45, L-52, L-59..L-62).
 */

import {
  EASES,
  SPRINGS,
  addClipRect,
  addExtra,
  addMask,
  breathe,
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

/** Build a polyline SVG `d` string tracing `pointAt(s)` from `0` to `endS`. */
function traceCurveD(pointAt, endS, samples = 14) {
  if (endS <= 0.004) return "";
  const n = Math.max(2, Math.ceil(samples * endS));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = pointAt((endS * i) / n);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

/** Build a circular arc SVG `d` string centered at `(cx, cy)` with radius `r` from `a0` to `a1` radians. */
function arcD(cx, cy, r, a0, a1) {
  const x0 = cx + r * Math.cos(a0);
  const y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy + r * Math.sin(a1);
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r.toFixed(2)} ${r.toFixed(2)} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export const STORIES = {
  // 1. aperture (true pure-flat 6-blade mechanical iris shutter via ctx.morph + addMask)
  aperture: {
    rung: 2,
    motionClass: "tools",
    means: "a camera: its six-blade iris shutter closes and opens",
    says: "Six flat shutter blades swirl closed inside the lens to a crisp pinhole, pause calmly, and open back to rest.",
    whyRung: "A circular lens cannot show capture by rotating alone; a masked flat 6-blade iris inside the ring acts out the real shutter.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const lens = svg.querySelector("circle");
      if (!lens) return;
      const cx = 12;
      const cy = 13;

      const { id: maskId, mask } = addMask(svg, { x: 6, y: 7, width: 12, height: 12, baseFill: "white" });
      const hole = addExtra(mask, "polygon", {
        points: "",
        fill: "black",
        stroke: "none",
      });
      const seams = addExtra(mask, "path", {
        d: "",
        fill: "none",
        stroke: "black",
        "stroke-width": "0.68",
        "stroke-linecap": "butt",
      });

      // Pure-flat currentColor iris disc mounted behind the lens stroke so the ring never thins (L-33)
      const irisDisc = addExtra(svg, "circle", {
        cx: String(cx),
        cy: String(cy),
        r: "3.6",
        fill: "currentColor",
        stroke: "none",
        mask: `url(#${maskId})`,
        opacity: "0",
      });
      svg.insertBefore(irisDisc, lens);

      ctx.morph({
        duration: 780,
        onUpdate(u) {
          let p = 0;
          if (u < 0.30) p = EASES.out(u / 0.30);
          else if (u < 0.56) p = 1; // Calm Ma hold at the iconic closed iris silhouette (L-61)
          else if (u < 0.94) p = 1 - EASES.inOut((u - 0.56) / 0.38);
          else p = 0;

          if (p < 0.01) {
            irisDisc.setAttribute("opacity", "0");
            return;
          }
          irisDisc.setAttribute("opacity", "1");

          const rHole = lerp(3.75, 0.9, p);
          const theta = lerp(0, 0.74, p);
          const pts = [];
          const segs = [];
          for (let k = 0; k < 6; k++) {
            const ang = theta + (k * Math.PI) / 3;
            const vx = cx + rHole * Math.cos(ang);
            const vy = cy + rHole * Math.sin(ang);
            pts.push(`${vx.toFixed(2)},${vy.toFixed(2)}`);
            // Tangent chord ray along edge (k -> k+1) extending past the outer lens rim
            const edgeAng = ang + (2 * Math.PI) / 3;
            const ex = vx + 4.6 * Math.cos(edgeAng);
            const ey = vy + 4.6 * Math.sin(edgeAng);
            segs.push(`M${vx.toFixed(2)} ${vy.toFixed(2)}L${ex.toFixed(2)} ${ey.toFixed(2)}`);
          }
          hole.setAttribute("points", pts.join(" "));
          seams.setAttribute("d", segs.join(" "));
        },
      });
    },
  },

  // 15. briefcase (handle pulls taut seamlessly as the weighted case lifts and swings from its grip)
  briefcase: {
    rung: 1,
    motionClass: "tools",
    means: "a briefcase: lifted by its handle and swung in hand",
    says: "The top handle pulls gently taut as the weighted case lifts and swings from its grip to rest.",
    whyRung: "Exploding the handle subpath lets the grip pull taut while staying welded to the case as the body swings.",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const rect = svg.querySelector("rect");
      const path = svg.querySelector("path");
      if (!rect || !path) return;
      const parts = explodePath(path);
      const handle = parts[0];
      const whole = wrapPart([rect, ...parts], [12, 3]);

      ctx.track(
        whole,
        {
          y: breathe(-0.85, { out: 170, hold: 150, back: 360 }),
          rotate: swing({ peak: 12.5, period: 350, decay: 0.44, cycles: 2, at: 30 }),
        },
        800
      );

      // Handle arch lifts slightly while its vertical legs stay seamlessly welded to y=6.5
      ctx.morph({
        duration: 780,
        onUpdate(u) {
          let lift = 0;
          if (u < 0.22) lift = EASES.out(u / 0.22);
          else if (u < 0.44) lift = 1;
          else if (u < 0.88) lift = 1 - EASES.inOut((u - 0.44) / 0.44);
          const h = 0.85 * lift;
          handle.setAttribute(
            "d",
            `M8 6.5V${(5 - h).toFixed(2)}c0-2 1-3 3-3h2c2 0 3 1 3 3V6.5`
          );
        },
      });
    },
  },

  // 30. clapperboard (real hinged top clap snapping down with coupled bottom-slate impact recoil — L-52)
  clapperboard: {
    rung: 1,
    motionClass: "tools",
    means: "a clapperboard: the hinged striped arm opens wide and claps shut",
    says: "The striped clapper arm opens 26 degrees on its left hinge, pauses, snaps shut with a crisp rebound, and jolts the slate.",
    whyRung: "Exact vector separation avoids clip-edge stroke slicing (L-33) and lets the slate answer the clap on its own spring (L-52).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const origChildren = [...svg.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      for (const ch of origChildren) ch.style.opacity = "0";

      // Exact bottom slate (y=9..21, rx=2.5 bottom corners, sealed horizontal top seam)
      const slateGroup = addExtra(svg, "g");
      slateGroup.dataset.fxPart = "true";
      slateGroup.style.transformBox = "view-box";
      slateGroup.style.transformOrigin = "12px 15px";
      addExtra(slateGroup, "path", {
        d: "M2.5 9H21.5V18.5A2.5 2.5 0 0 1 19 21H5A2.5 2.5 0 0 1 2.5 18.5Z",
        fill: "none",
        stroke: "currentColor",
      });

      // Exact hinged striped top clapper arm pivoting around its left hinge [2.5, 9]
      const clapperGroup = addExtra(svg, "g");
      clapperGroup.dataset.fxPart = "true";
      clapperGroup.style.transformBox = "view-box";
      clapperGroup.style.transformOrigin = "2.5px 9px";
      addExtra(clapperGroup, "path", {
        d: "M2.5 9V5.5A2.5 2.5 0 0 1 5 3H19A2.5 2.5 0 0 1 21.5 5.5V9Z",
        fill: "none",
        stroke: "currentColor",
      });
      addExtra(clapperGroup, "path", {
        d: "M8 3L11 9M16 3L19 9",
        fill: "none",
        stroke: "currentColor",
      });

      // Driver: top arm lifts to -26°, holds Ma beat, snaps swiftly onto impact at 450ms, rebounds cleanly
      ctx.track(
        clapperGroup,
        {
          rotate: keys(
            [
              [0, 0],
              [200, -26],
              [340, -26],
              [450, 0],
              [525, -5.5],
              [605, 0],
              [665, -1.4],
              [740, 0],
            ],
            "out"
          ),
        },
        780
      );

      // Driven: bottom slate absorbs the clap impact at 450ms on a crisp coupled recoil spring (L-52)
      ctx.track(
        slateGroup,
        {
          y: keys(
            [
              [0, 0],
              [445, 0],
              [490, 1.15],
              [580, -0.25],
              [680, 0],
            ],
            "out"
          ),
          rotate: keys(
            [
              [0, 0],
              [445, 0],
              [490, 2.4],
              [585, -0.6],
              [690, 0],
            ],
            "out"
          ),
        },
        780
      );
    },
  },

  // 40. corner-radius (live radius morph sweeping round -> tight -> rest with calm Ma beats)
  "corner-radius": {
    rung: 1,
    motionClass: "tools",
    means: "a corner radius handle: dragging it rounds and sharpens the corner",
    says: "The handle glides diagonally as the corner sweeps into a deep curve, holds, tightens sharply, and returns.",
    whyRung: "Directly morphing the arc geometry and tracking center dot shows the exact mechanism of a radius control.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const arc = svg.querySelector("path");
      const dot = svg.querySelector("circle");
      if (!arc || !dot) return;
      ctx.morph({
        duration: 820,
        onUpdate(u) {
          let r = 6.5;
          if (u < 0.28) r = lerp(6.5, 11.4, EASES.out(u / 0.28));
          else if (u < 0.44) r = 11.4; // Calm Ma hold at deep rounded curve (L-61)
          else if (u < 0.66) r = lerp(11.4, 3.1, EASES.inOut((u - 0.44) / 0.22));
          else if (u < 0.78) r = 3.1; // Crisp hold at tight sharp corner with clean dot clearance
          else if (u < 0.96) r = lerp(3.1, 6.5, EASES.out((u - 0.78) / 0.18));
          const c = 3.5 + r;
          arc.setAttribute(
            "d",
            `M3.5 21V${c.toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${r.toFixed(2)}-${r.toFixed(2)}H21`
          );
          dot.setAttribute("cx", c.toFixed(2));
          dot.setAttribute("cy", c.toFixed(2));
        },
      });
    },
  },

  // 49. file-pen (pen glides onto the page and writes a held ink line directly beneath its nib — L-34, L-45)
  "file-pen": {
    rung: 2,
    motionClass: "tools",
    means: "a document with a pen: the pen writes a line on the page",
    says: "The page holds steady while the pen writes a crisp ink line beneath its tip and returns; the line stays while hovered.",
    whyRung: "The nib travels as ink draws directly under it (L-34), and the written line stays on hover while the pen returns (L-45).",
    holds: true,
    duration: 660,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (paths.length < 2) return;
      const penPath = paths[1];
      const penGroup = wrapPart(penPath, [0, 0]);

      const ink = addExtra(svg, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      // Mount ink beneath the pen so the nib always reads clearly on top
      svg.insertBefore(ink, penGroup);

      // Exact nib tip at rest is (12.3, 20.8); written line runs inside the page body (6.8..12.6, y=15.6)
      const tipRest = [12.3, 20.8];
      const linePoint = (s) => [
        lerp(6.8, 12.6, s),
        15.6 - 0.5 * Math.sin(2 * Math.PI * s) * Math.sin(Math.PI * s),
      ];

      ctx.morph({
        duration: 660,
        onUpdate(u) {
          let tx = tipRest[0];
          let ty = tipRest[1];
          let rot = 0;
          let drawS = 0;

          if (u < 0.22) {
            const k = EASES.out(u / 0.22);
            const [sx, sy] = linePoint(0);
            tx = lerp(tipRest[0], sx, k);
            ty = lerp(tipRest[1], sy, k) - 1.1 * Math.sin(Math.PI * k);
            rot = lerp(0, -8, k);
            drawS = 0;
          } else if (u < 0.72) {
            const s = EASES.inOut((u - 0.22) / 0.50);
            [tx, ty] = linePoint(s);
            rot = lerp(-8, 4, s) - 2.5 * Math.sin(2 * Math.PI * s);
            drawS = s;
          } else {
            const k = EASES.inOut((u - 0.72) / 0.28);
            const [ex, ey] = linePoint(1);
            tx = lerp(ex, tipRest[0], k);
            ty = lerp(ey, tipRest[1], k) - 1.0 * Math.sin(Math.PI * k);
            rot = lerp(4, 0, k);
            drawS = 1;
          }

          const dx = tx - tipRest[0];
          const dy = ty - tipRest[1];
          penGroup.setAttribute(
            "transform",
            `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(2)} ${tipRest[0]} ${tipRest[1]})`
          );

          const d = traceCurveD(linePoint, drawS, 14);
          if (d) {
            ink.setAttribute("d", d);
            ink.setAttribute("opacity", "1");
          } else {
            ink.setAttribute("d", "");
            ink.setAttribute("opacity", "0");
          }
        },
      });
    },
  },

  // 62. hammer (pivots from exact handle base [4.6, 20.7] into a crisp weighted strike and damped return)
  hammer: {
    rung: 1,
    motionClass: "tools",
    means: "a hammer: it swings forward from its grip to strike",
    says: "The hammer drives decisively forward from its handle base into a crisp strike, pauses on impact, and rebounds home.",
    whyRung: "Moves immediately in the strike direction with zero wrong-way wind-up (L-43) and exact handle-base pivot.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [4.6, 20.7]);
      ctx.track(
        whole,
        {
          rotate: keys(
            [
              [0, 0],
              [190, 26],
              [250, 22.5],
              [315, 25.5],
              [440, -4.5],
              [575, 1.5],
              [720, 0],
            ],
            "out"
          ),
          y: keys(
            [
              [0, 0],
              [190, 0.7],
              [315, 0.5],
              [460, -0.35],
              [640, 0],
            ],
            "out"
          ),
        },
        760
      );
    },
  },

  // 68. image (sun rises over a smooth parallax mountain ridge whose slopes stay welded to the photo frame)
  image: {
    rung: 1,
    motionClass: "tools",
    means: "a landscape photo: the sun rises over the mountain ridge",
    says: "The frame holds steady while the sun arcs into the sky and the mountain ridge glides in calm parallax.",
    whyRung: "Morphing the 45-degree ridge keeps both endpoints welded to the frame walls with full stroke weight (L-33).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const sun = c.children[1];
      const ridge = c.children[2];
      if (!sun || !ridge) return;

      ctx.morph({
        duration: 820,
        onUpdate(u) {
          let p = 0;
          if (u < 0.30) p = EASES.out(u / 0.30);
          else if (u < 0.54) p = 1; // Calm Ma hold at sunlit zenith (L-61)
          else if (u < 0.94) p = 1 - EASES.inOut((u - 0.54) / 0.40);

          // Sun rises along a gentle sky arc inside the frame
          const sx = 9 - 0.8 * p;
          const sy = 9 - 2.0 * p;
          sun.setAttribute("cx", sx.toFixed(2));
          sun.setAttribute("cy", sy.toFixed(2));

          // Mountain peak glides right in opposite parallax while 45° slopes stay welded to straight frame walls
          const dx = 1.35 * p;
          const dy = -0.45 * p;
          const pxR = 17.914 + dx;
          const pxL = 15.086 + dx;
          const py = 11.914 + dy;
          const yRight = py + (21 - pxR);
          const xBot = pxL - (21 - py);
          ridge.setAttribute(
            "d",
            `M21 ${yRight.toFixed(2)}L${pxR.toFixed(2)} ${py.toFixed(2)}a2 2 0 0 0-2.828 0L${xBot.toFixed(2)} 21`
          );
        },
      });
    },
  },

  // 93. palette (palette tilts in hand while the four paint swatches bloom sequentially as sampled)
  palette: {
    rung: 1,
    motionClass: "tools",
    means: "an artist's palette: tilted in hand as each paint well is sampled",
    says: "The palette tilts calmly around its thumb grip while its four paint wells bloom in sequence around the arc.",
    whyRung: "Acts with the palette's actual four swatch circles via pure geometry (zero stroke scaling) coupled to the hand tilt.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // Order swatches clockwise along the palette arc: left -> top-left -> top-right -> right
      const swatches = [kids[3], kids[4], kids[1], kids[2]].filter(Boolean);
      const whole = wrapPart(kids, [14.5, 18]);

      ctx.track(whole, { rotate: swing({ peak: -11, period: 370, decay: 0.45, cycles: 2 }) }, 820);

      ctx.morph({
        duration: 820,
        onUpdate(u) {
          const t = u * 820;
          swatches.forEach((dot, idx) => {
            const start = 50 + idx * 95;
            const win = 300;
            const local = (t - start) / win;
            const pulse = local > 0 && local < 1 ? Math.sin(Math.PI * local) : 0;
            dot.setAttribute("r", (0.5 + 0.65 * pulse).toFixed(2));
          });
        },
      });
    },
  },

  // 101. pen-tool (vector nib sweeps a Bézier curve directly behind its tip; curve holds while nib returns — L-34, L-45)
  "pen-tool": {
    rung: 2,
    motionClass: "tools",
    means: "a vector pen nib: it drafts a smooth curve from its tip",
    says: "The pen nib sweeps a graceful vector arc as ink flows directly from its tip, then returns while the curve stays.",
    whyRung: "A drafting tool moves as it draws (L-34); the drafted curve stays while hovered and only the nib returns (L-45).",
    holds: true,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const nibParts = [...c.children];
      const nibGroup = wrapPart(nibParts, [0, 0]);

      const curve = addExtra(c, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.96",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      c.insertBefore(curve, nibGroup);

      // Exact tip at rest in c's local space is (2.3, 2.3); wrist pivot at [15, 15]
      const ox = 15;
      const oy = 15;
      const tx0 = 2.3;
      const ty0 = 2.3;

      const poseAt = (s) => {
        const deg = 24 * s;
        const dx = 1.6 * s;
        const dy = 3.8 * s * s;
        return { deg, dx, dy };
      };
      const tipAt = (s) => {
        const { deg, dx, dy } = poseAt(s);
        const rad = (deg * Math.PI) / 180;
        const rx = ox + (tx0 - ox) * Math.cos(rad) - (ty0 - oy) * Math.sin(rad);
        const ry = oy + (tx0 - ox) * Math.sin(rad) + (ty0 - oy) * Math.cos(rad);
        return [rx + dx, ry + dy];
      };

      ctx.morph({
        duration: 640,
        onUpdate(u) {
          let penS = 0;
          let drawS = 0;
          if (u < 0.62) {
            const s = EASES.inOut(u / 0.62);
            penS = s;
            drawS = s;
          } else if (u < 0.72) {
            penS = 1; // Brief calm apex beat at end of vector stroke (L-61)
            drawS = 1;
          } else {
            const k = EASES.inOut((u - 0.72) / 0.28);
            penS = 1 - k;
            drawS = 1;
          }

          const { deg, dx, dy } = poseAt(penS);
          nibGroup.setAttribute(
            "transform",
            `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${deg.toFixed(2)} ${ox} ${oy})`
          );

          const d = traceCurveD(tipAt, drawS, 16);
          if (d) {
            curve.setAttribute("d", d);
            curve.setAttribute("opacity", "1");
          } else {
            curve.setAttribute("d", "");
            curve.setAttribute("opacity", "0");
          }
        },
      });
    },
  },

  // 102. pencil (nib writes a cursive ink wave locked 1:1 beneath its tip; line holds while pencil returns — L-34, L-45)
  pencil: {
    rung: 2,
    motionClass: "tools",
    means: "a pencil: its tip writes a crisp line across the baseline",
    says: "The pencil glides across as a cursive ink line flows directly under its tip, then returns while the line holds.",
    whyRung: "Tip and ink are locked 1:1 in one morph so the tool truly writes (L-34), leaving the mark on hover (L-45).",
    holds: true,
    duration: 620,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const pencilGroup = wrapPart([...c.children], [0, 0]);

      const line = addExtra(c, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      c.insertBefore(line, pencilGroup);

      // Exact pencil tip at rest is (2.3, 21.7); gentle tilt keeps eraser tidy while writing a bold baseline
      const tip0 = [2.3, 21.7];
      const linePoint = (s) => [
        tip0[0] + 11.2 * s,
        tip0[1] - 0.65 * Math.sin(2.5 * Math.PI * s) * Math.sin(Math.PI * s),
      ];

      ctx.morph({
        duration: 620,
        onUpdate(u) {
          let tx = tip0[0];
          let ty = tip0[1];
          let rot = 0;
          let drawS = 0;

          if (u < 0.62) {
            const s = EASES.inOut(u / 0.62);
            [tx, ty] = linePoint(s);
            rot = -10 * Math.sin(Math.PI * 0.65 * s) - 2.5 * Math.sin(2.5 * Math.PI * s);
            drawS = s;
          } else if (u < 0.72) {
            [tx, ty] = linePoint(1);
            rot = -8.9; // Brief calm beat at end of stroke (L-61)
            drawS = 1;
          } else {
            const k = EASES.inOut((u - 0.72) / 0.28);
            const [ex, ey] = linePoint(1);
            tx = lerp(ex, tip0[0], k);
            ty = lerp(ey, tip0[1], k) - 1.2 * Math.sin(Math.PI * k);
            rot = lerp(-8.9, 0, k);
            drawS = 1;
          }

          const dx = tx - tip0[0];
          const dy = ty - tip0[1];
          pencilGroup.setAttribute(
            "transform",
            `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(2)} ${tip0[0]} ${tip0[1]})`
          );

          const d = traceCurveD(linePoint, drawS, 16);
          if (d) {
            line.setAttribute("d", d);
            line.setAttribute("opacity", "1");
          } else {
            line.setAttribute("d", "");
            line.setAttribute("opacity", "0");
          }
        },
      });
    },
  },

  // 107. play (triangle launches forward as pure-flat ink sweeps left-to-right across its interior)
  play: {
    rung: 1,
    motionClass: "tools",
    means: "a play button: playback engages and advances forward",
    says: "The play triangle nudges forward as flat ink sweeps cleanly across it, pauses at peak, and springs home.",
    whyRung: "Immediate forward launch (L-43) paired with a pure-flat interior fill sweep tells playback engagement at a glance (L-59).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const tri = c.querySelector("path");
      if (!tri) return;

      const clipId = addClipRect(svg, 4, 2, 0, 20);
      const clipRect = svg.querySelector(`#${clipId} rect`);
      const fillClone = addExtra(c, "path", {
        d: tri.getAttribute("d") || "",
        fill: "currentColor",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      c.insertBefore(fillClone, tri);

      const group = wrapPart([fillClone, tri], [12, 12]);
      ctx.track(
        group,
        { x: lunge(2.4, { anticipate: 0, out: 170, hold: 150, ease: "out", spring: SPRINGS.home }) },
        740
      );

      ctx.morph({
        duration: 740,
        onUpdate(u) {
          let x = 4;
          let w = 0;
          if (u < 0.28) {
            w = lerp(0, 18, EASES.out(u / 0.28));
          } else if (u < 0.50) {
            w = 18; // Calm Ma hold solidly filled at forward apex (L-61)
          } else if (u < 0.78) {
            x = lerp(4, 22, EASES.inOut((u - 0.50) / 0.28));
            w = Math.max(0, 22 - x);
          }
          clipRect.setAttribute("x", x.toFixed(2));
          clipRect.setAttribute("width", w.toFixed(2));
        },
      });
    },
  },

  // 108. play-circle (matched sibling of play: outer ring holds steady while inner triangle launches with flat ink sweep)
  "play-circle": {
    rung: 1,
    motionClass: "tools",
    means: "a framed play button: playback engages inside the ring",
    says: "The outer ring holds steady while the inner play triangle nudges right with a crisp flat ink sweep and springs home.",
    whyRung: "Matches play sibling exactly (L-47) with zero wrong-way wind-up (L-43) while holding the frame steady (L-30).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const tri = c.children[0];
      if (!tri) return;

      const clipId = addClipRect(svg, 8, 7, 0, 10);
      const clipRect = svg.querySelector(`#${clipId} rect`);
      const fillClone = addExtra(c, "path", {
        d: tri.getAttribute("d") || "",
        fill: "currentColor",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      c.insertBefore(fillClone, tri);

      const group = wrapPart([fillClone, tri], [12, 12]);
      ctx.track(
        group,
        { x: lunge(2.0, { anticipate: 0, out: 170, hold: 150, ease: "out", spring: SPRINGS.home }) },
        740
      );

      ctx.morph({
        duration: 740,
        onUpdate(u) {
          let x = 8;
          let w = 0;
          if (u < 0.28) {
            w = lerp(0, 9, EASES.out(u / 0.28));
          } else if (u < 0.50) {
            w = 9; // Calm Ma hold solidly filled at forward apex (L-61)
          } else if (u < 0.78) {
            x = lerp(8, 17, EASES.inOut((u - 0.50) / 0.28));
            w = Math.max(0, 17 - x);
          }
          clipRect.setAttribute("x", x.toFixed(2));
          clipRect.setAttribute("width", w.toFixed(2));
        },
      });
    },
  },

  // 119. search (roaming magnifying glass that pauses to tighten pure-flat inner focus arcs on its target)
  search: {
    rung: 2,
    motionClass: "tools",
    means: "a magnifying glass: it roams to scan and locks focus",
    says: "The magnifying glass sweeps across to scan, pauses as two crisp focus arcs tighten inside the lens, and returns to rest.",
    whyRung: "Pairs the roaming search arc with pure-flat contracting lens focus marks (zero scale) and a calm Ma lock-on beat (L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const glassGroup = wrapPart([...c.children], [0, 0]);

      const focusArcs = addExtra(glassGroup, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.55",
        "stroke-linecap": "round",
        opacity: "0",
      });

      const cx = 11;
      const cy = 11;

      ctx.morph({
        duration: 840,
        onUpdate(u) {
          // Roaming path: sweeps up-left -> pauses at upper-right target -> sweeps lower arc home
          let gx = 0;
          let gy = 0;
          let rot = 0;
          let rFocus = 5.4;
          let fOp = 0;

          if (u < 0.34) {
            const k = EASES.out(u / 0.34);
            const ang = lerp(-Math.PI, -Math.PI * 0.22, k);
            gx = 1.75 * (Math.cos(ang) + 1) - 0.45 * Math.sin(Math.PI * k);
            gy = 1.55 * Math.sin(ang);
            rot = lerp(0, -7, k);
            // Focus arcs appear near scan apex and begin tightening
            const fk = Math.max(0, (k - 0.45) / 0.55);
            fOp = fk;
            rFocus = lerp(5.5, 4.3, fk);
          } else if (u < 0.58) {
            // Calm Ma pause on target while focus arcs lock cleanly inward (r: 4.3 -> 3.3)
            const fk = EASES.out(Math.min(1, (u - 0.34) / 0.14));
            gx = 1.75 * (Math.cos(-Math.PI * 0.22) + 1);
            gy = 1.55 * Math.sin(-Math.PI * 0.22);
            rot = -7;
            fOp = 1;
            rFocus = lerp(4.3, 3.3, fk);
          } else if (u < 0.96) {
            const k = EASES.inOut((u - 0.58) / 0.38);
            const ang = lerp(-Math.PI * 0.22, Math.PI, k);
            gx = 1.75 * (Math.cos(ang) + 1);
            gy = 1.55 * Math.sin(ang);
            rot = lerp(-7, 0, k);
            const release = Math.min(1, k / 0.42);
            fOp = 1 - release;
            rFocus = lerp(3.3, 5.4, release);
          }

          glassGroup.setAttribute(
            "transform",
            `translate(${gx.toFixed(2)} ${gy.toFixed(2)}) rotate(${rot.toFixed(2)} ${cx} ${cy})`
          );

          if (fOp > 0.02) {
            const d1 = arcD(cx, cy, rFocus, Math.PI * 1.08, Math.PI * 1.44);
            const d2 = arcD(cx, cy, rFocus, Math.PI * 0.08, Math.PI * 0.44);
            focusArcs.setAttribute("d", `${d1} ${d2}`);
            focusArcs.setAttribute("opacity", fOp.toFixed(2));
          } else {
            focusArcs.setAttribute("d", "");
            focusArcs.setAttribute("opacity", "0");
          }
        },
      });
    },
  },

  // 134. square-pen (frame holds steady while pencil writes a held ink line directly beneath its nib — L-34, L-45)
  "square-pen": {
    rung: 2,
    motionClass: "tools",
    means: "a compose pad: the pencil writes a line inside the box",
    says: "The box holds steady while the pencil writes a crisp ink line beneath its tip and returns; the line stays while hovered.",
    whyRung: "Nib and ink move 1:1 in one morph inside the held frame (L-34) and the written mark holds on hover (L-45).",
    holds: true,
    duration: 640,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (paths.length < 2) return;
      const pencilPath = paths[1];
      const pencilGroup = wrapPart(pencilPath, [0, 0]);

      const ink = addExtra(svg, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      svg.insertBefore(ink, pencilGroup);

      // Exact pencil nib tip at rest is (8.0, 16.0); glides slightly down-left to write a crisp clear line inside the box
      const tip0 = [8.0, 16.0];
      const linePoint = (s) => [
        lerp(6.5, 16.0, s),
        17.5 - 0.5 * Math.sin(2 * Math.PI * s) * Math.sin(Math.PI * s),
      ];

      ctx.morph({
        duration: 640,
        onUpdate(u) {
          let tx = tip0[0];
          let ty = tip0[1];
          let rot = 0;
          let drawS = 0;

          if (u < 0.16) {
            const k = EASES.out(u / 0.16);
            const [sx, sy] = linePoint(0);
            tx = lerp(tip0[0], sx, k);
            ty = lerp(tip0[1], sy, k) - 0.6 * Math.sin(Math.PI * k);
            rot = lerp(0, -6, k);
            drawS = 0;
          } else if (u < 0.70) {
            const s = EASES.inOut((u - 0.16) / 0.54);
            [tx, ty] = linePoint(s);
            rot = lerp(-6, -11, s) - 2.4 * Math.sin(2 * Math.PI * s);
            drawS = s;
          } else {
            const k = EASES.inOut((u - 0.70) / 0.30);
            const [ex, ey] = linePoint(1);
            tx = lerp(ex, tip0[0], k);
            ty = lerp(ey, tip0[1], k) - 1.1 * Math.sin(Math.PI * k);
            rot = lerp(-11, 0, k);
            drawS = 1;
          }

          const dx = tx - tip0[0];
          const dy = ty - tip0[1];
          pencilGroup.setAttribute(
            "transform",
            `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(2)} ${tip0[0]} ${tip0[1]})`
          );

          const d = traceCurveD(linePoint, drawS, 14);
          if (d) {
            ink.setAttribute("d", d);
            ink.setAttribute("opacity", "1");
          } else {
            ink.setAttribute("d", "");
            ink.setAttribute("opacity", "0");
          }
        },
      });
    },
  },

  // 151. wand-2 (wand flicks from handle; 3 sparkles burst slightly outward and spin-twinkle in cascade — L-52)
  "wand-2": {
    rung: 1,
    motionClass: "tools",
    means: "a magic wand: it flicks and casts three sparkles",
    says: "The wand flicks from its handle while the three sparkles radiate outward and twinkle a crisp quarter turn in cascade.",
    whyRung: "Wand drives first; each exploded sparkle answers on its own staggered spring and outward breath (L-52).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      const wand = wrapPart([parts[0], parts[1]], [4.5, 20.5]);
      const sp1 = wrapPart([parts[2], parts[3]], [5, 4.5]);
      const sp2 = wrapPart([parts[4], parts[5]], [18, 4]);
      const sp3 = wrapPart([parts[6], parts[7]], [20, 19]);

      // Driver: crisp cast flick from handle with brief apex breath and smooth settle
      ctx.track(
        wand,
        {
          rotate: keys(
            [
              [0, 0],
              [170, -16],
              [240, -15],
              [420, 7],
              [620, -2.5],
              [800, 0],
            ],
            "out"
          ),
        },
        840
      );

      // Driven: sparkles radiate outward from the wand tip and spin 90° onto exact 4-fold symmetry rest
      const bursts = [
        { el: sp1, dx: -1.1, dy: -1.1, at: 95 },
        { el: sp2, dx: 0.9, dy: -1.15, at: 185 },
        { el: sp3, dx: 1.15, dy: 1.0, at: 275 },
      ];
      for (const { el, dx, dy, at } of bursts) {
        ctx.track(
          el,
          {
            x: breathe(dx, { at, out: 140, hold: 110, back: 250 }),
            y: breathe(dy, { at, out: 140, hold: 110, back: 250 }),
            rotate: settle(90, { from: 0, at, spring: SPRINGS.brisk }),
            opacity: keys(
              [
                [0, 1],
                [at, 1],
                [at + 75, 0.25],
                [at + 210, 1],
                [840, 1],
              ],
              "soft"
            ),
          },
          840
        );
      }
    },
  },
};
