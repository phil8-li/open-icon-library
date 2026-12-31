/** Open Icon Library stories — category: tools (16 icons). */
/**
 * Authored icon animation stories for the tools & media category in @phil8-li/open-icon-library.
 * Built strictly on the icon-animation skill (Story -> Clarity -> Delight; pure-flat monochrome ink,
 * zero stroke scaling, coupled 2-body springs, calm "Ma" beat holds — L-34, L-45, L-52, L-59..L-62).
 */

import {
  EASES,
  SPRINGS,
  addClipPath,
  addClipRect,
  addExtra,
  addMask,
  breathe,
  clamp01,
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

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Point on `el`'s outline (sampled along its length, mapped through every ancestor `transform`
 * up to the <svg>, i.e. into viewBox units) that maximises `score(x, y)`. Lets a story read a tip,
 * nib or grip from the glyph instead of hard-coding it, so it survives redraws.
 */
function extremePoint(el, score, samples = 240) {
  if (!el || typeof el.getTotalLength !== "function") return null;
  let m = new DOMMatrix();
  for (let n = el; n && n.tagName && n.tagName.toLowerCase() !== "svg"; n = n.parentNode) {
    const t = n.transform && n.transform.baseVal && n.transform.baseVal.consolidate();
    if (t) m = DOMMatrix.fromMatrix(t.matrix).multiply(m);
  }
  const L = el.getTotalLength();
  let best = null;
  let bestS = -Infinity;
  for (let i = 0; i <= samples; i++) {
    const q = el.getPointAtLength((L * i) / samples);
    const p = new DOMPoint(q.x, q.y).matrixTransform(m);
    const sc = score(p.x, p.y);
    if (sc > bestS) {
      bestS = sc;
      best = [p.x, p.y];
    }
  }
  return best;
}

/**
 * Shared by `play` and `play-circle`: the triangle nudges forward while a flat fill copy of its own
 * path sweeps in from the back edge (clip read from the triangle's bbox), holds full, then runs out
 * ahead as the triangle springs home. Smooth in/out eases keep every 10 ms step small (no pop).
 */
function animatePlayFill(svg, ctx, { select, travel, duration }) {
  const c = shapeContainer(svg);
  const tri = select(c);
  if (!tri) return;
  const b = tri.getBBox();
  const x0 = b.x - 1.2;
  const x1 = b.x + b.width + 1.2;
  const clipId = addClipRect(svg, x0, b.y - 1.2, 0, b.height + 2.4);
  const clipRect = svg.querySelector(`#${clipId} rect`);
  const fillClone = addExtra(c, "path", {
    d: tri.getAttribute("d") || "",
    fill: "currentColor",
    stroke: "none",
    "clip-path": `url(#${clipId})`,
  });
  c.insertBefore(fillClone, tri);

  const group = wrapPart([fillClone, tri], [12, 12]);
  ctx.track(group, { x: lunge(travel, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, duration);

  ctx.morph({
    duration,
    onUpdate(_, ms) {
      let x = x0;
      let w = 0;
      if (ms < 200) {
        w = (x1 - x0) * EASES.inOut(ms / 200);
      } else if (ms < 340) {
        w = x1 - x0;
      } else if (ms < 560) {
        x = lerp(x0, x1, EASES.inOut((ms - 340) / 220));
        w = x1 - x;
      }
      clipRect.setAttribute("x", x.toFixed(3));
      clipRect.setAttribute("width", Math.max(0, w).toFixed(3));
    },
  });
}

export const STORIES = {
  ...{
  // 1. aperture (true pure-flat 6-blade mechanical iris shutter via ctx.morph + addMask)
  aperture: {
    rung: 2,
    motionClass: "tools",
    means: "a camera: its iris shutter closes and opens",
    says: "The camera dips as its shutter is pressed while a flat six-sided iris turns closed inside the lens to a 2u opening, pauses, and opens back to rest.",
    whyRung: "A round lens cannot show capture by rotating; a masked flat iris inside the lens ring acts out the real shutter, and the press dips the body. Thin blade seams are left out: under 2u they blur at 16 px.",
    holds: false,
    duration: 660,
    animate(svg, ctx) {
      const lens = svg.querySelector("circle");
      if (!lens) return;
      const cx = Number(lens.getAttribute("cx"));
      const cy = Number(lens.getAttribute("cy"));
      const r = Number(lens.getAttribute("r"));

      const { id: maskId, mask } = addMask(svg, { x: cx - r - 2, y: cy - r - 2, width: 2 * r + 4, height: 2 * r + 4, baseFill: "white" });
      const hole = addExtra(mask, "polygon", { points: "", fill: "black", stroke: "none" });
      // Flat iris disc behind the lens stroke. Its rim hides under the ring's ink, so the open iris shows nothing.
      const iris = addExtra(svg, "circle", { cx, cy, r, fill: "currentColor", stroke: "none", mask: `url(#${maskId})`, visibility: "hidden" });
      svg.insertBefore(iris, lens);

      const body = wrapWhole(svg, [12, 12]);
      ctx.track(body, { y: keys([[0, 0], [140, 0.8], [200, 0.8], [360, 0]], "inOut") }, 660);

      const close = keys([[0, 0], [30, 0], [190, 1], [310, 1], [560, 0]], "inOut");
      ctx.morph({
        duration: 660,
        onUpdate(_, ms) {
          const p = close(ms);
          iris.setAttribute("visibility", p > 0.01 ? "visible" : "hidden");
          // Corner radius of the hexagon: outside the lens when open, a 2u wide opening when closed.
          const R = lerp((r + 0.2) / Math.cos(Math.PI / 6), 1.15, p);
          const turn = lerp(0, Math.PI / 3, p);
          hole.setAttribute("points", Array.from({ length: 6 }, (_v, k) => {
            const a = turn + (k * Math.PI) / 3;
            return `${(cx + R * Math.cos(a)).toFixed(3)},${(cy + R * Math.sin(a)).toFixed(3)}`;
          }).join(" "));
        },
      });
    },
  },
  },

  ...{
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
      const whole = wrapPart([rect, ...parts], [12, 2]);

      ctx.track(
        whole,
        {
          // the case spans the full width (ink 1..23): lift 0.5u (+0.45u handle) and swing only +-3 deg about the
          // grip so the bottom corners stay inside the viewBox
          y: breathe(-0.5, { out: 170, hold: 150, back: 300 }),
          rotate: swing({ peak: 3, period: 360, decay: 0.44, cycles: 2, at: 30 }),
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
          const h = 0.45 * lift;
          handle.setAttribute(
            "d",
            `M8 6.5V${(5 - h).toFixed(2)}c0-2 1-3 3-3h2c2 0 3 1 3 3V6.5`
          );
        },
      });
    },
  },
  },

  ...{
  // 30. clapperboard (hinged arm lifts 10° as the board dips in phase, claps shut with one small rebound)
  clapperboard: {
    rung: 1,
    motionClass: "tools",
    means: "a clapperboard: the hinged striped arm opens and claps shut",
    says: "The striped clapper arm lifts 10 degrees on its left hinge as the board dips, pauses, claps shut with one small rebound.",
    whyRung: "Exact vector separation avoids clip-edge stroke slicing (L-33); the whole board dips in phase with the opening so the raised arm stays inside the frame.",
    holds: false,
    duration: 680,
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

      // Open: arm lifts to -10° by 190 ms while both parts dip 1.4u in phase (keeps the raised
      // corner inside the frame). Hold to 310 ms. Clap: the arm accelerates shut by 455 ms as the
      // dip is undone, then one small -2° rebound settles by 580 ms.
      const OPEN_END = 190;
      const HOLD_END = 310;
      const CLAP = 455;
      const angle = (ms) => {
        if (ms <= 0) return 0;
        if (ms < OPEN_END) return -10 * EASES.out(ms / OPEN_END);
        if (ms < HOLD_END) return -10;
        if (ms < CLAP) {
          const u = (ms - HOLD_END) / (CLAP - HOLD_END);
          return -10 * (1 - u * u * (0.4 + 0.6 * u));
        }
        if (ms < 580) return -2 * Math.sin((Math.PI * (ms - CLAP)) / 125);
        return 0;
      };
      const dip = (ms) => {
        if (ms <= 0) return 0;
        if (ms < OPEN_END) return 1.4 * EASES.out(ms / OPEN_END);
        if (ms < HOLD_END) return 1.4;
        if (ms < CLAP) return 1.4 * (1 - EASES.inOut((ms - HOLD_END) / (CLAP - HOLD_END)));
        return 0;
      };
      ctx.track(clapperGroup, { rotate: angle, y: dip }, 680);
      ctx.track(slateGroup, { y: dip }, 680);
    },
  },
  },

  ...{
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
  },

  ...{
  // 49. file-pen (pen glides onto the page and writes a held ink line directly beneath its nib — L-34, L-45)
  "file-pen": {
    rung: 2,
    motionClass: "tools",
    means: "a document with a pen: the pen writes a line on the page",
    says: "The page holds steady while the pen steps onto it, writes a short ink line from its nib, and glides home; the line stays while hovered.",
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

      // Nib = the pen outline's furthest point toward bottom-left (read from the glyph). The pen
      // steps up-left onto the page body, writes a short line there (inside the page, clear of its
      // bottom edge), leaning back (+5..7 deg about the nib) so its cap stays off the fold, and
      // glides home; the line stays while hovered.
      const tipRest = extremePoint(penPath, (x, y) => y - x) || [13, 21.5];
      const linePoint = (s) => [lerp(6.4, 9.9, s), 17.9 - 0.15 * Math.sin(2 * Math.PI * s)];

      ctx.morph({
        duration: 660,
        onUpdate(_, ms) {
          let tx = tipRest[0];
          let ty = tipRest[1];
          let rot = 0;
          let drawS = 0;

          if (ms < 160) {
            const k = EASES.inOut(ms / 160);
            const [sx, sy] = linePoint(0);
            tx = lerp(tipRest[0], sx, k);
            ty = lerp(tipRest[1], sy, k) - 0.8 * Math.sin(Math.PI * k);
            rot = lerp(0, 5, k);
          } else if (ms < 430) {
            const s = EASES.inOut((ms - 160) / 270);
            [tx, ty] = linePoint(s);
            rot = lerp(5, 7, s);
            drawS = s;
          } else {
            const k = EASES.inOut(Math.min(1, (ms - 430) / 220));
            const [ex, ey] = linePoint(1);
            tx = lerp(ex, tipRest[0], k);
            ty = lerp(ey, tipRest[1], k) - 0.8 * Math.sin(Math.PI * k);
            rot = lerp(7, 0, k);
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
  },

  ...{
  // 62. hammer (pivots from the handle's end (read from the glyph), accelerates into a 12° strike, holds, eases home)
  hammer: {
    rung: 1,
    motionClass: "tools",
    means: "a hammer: it swings forward from its grip to strike",
    says: "The hammer swings forward from its grip, accelerating into a crisp strike, holds on impact, and eases home.",
    whyRung: "Moves immediately in the strike direction with zero wrong-way wind-up (L-43) about the exact grip pivot; a short sideways draw keeps the head inside the frame.",
    holds: false,
    duration: 660,
    animate(svg, ctx) {
      // Grip pivot = the furthest ink toward bottom-left (the handle's end), read from the glyph so
      // the rig survives redraws (it was (4.6, 20.7) on the rotated-group drawing).
      const shapes = [...svg.querySelectorAll("path,rect,circle,line,polyline")];
      let grip = null;
      for (const el of shapes) {
        const q = extremePoint(el, (x, y) => y - x);
        if (q && (!grip || q[1] - q[0] > grip[1] - grip[0])) grip = q;
      }
      const whole = wrapWhole(svg, grip || [4.6, 20.7]);
      // Strike: accelerate into impact at 210 ms (a swung head speeds up until it hits), hold the
      // contact pose to 300 ms, then ease back over 275 ms with no upward kick.
      const strike = (peak) => (ms) => {
        if (ms <= 0) return 0;
        if (ms < 210) {
          const u = ms / 210;
          return peak * (0.55 * u * u + 0.45 * EASES.inOut(u));
        }
        if (ms < 300) return peak;
        if (ms < 575) return peak * (1 - EASES.inOut((ms - 300) / 275));
        return 0;
      };
      ctx.track(whole, { rotate: strike(12), x: strike(-1.4) }, 660);
    },
  },
  },

  ...{
  // 68. image (sun rises over a smooth parallax mountain ridge whose slopes stay welded to the photo frame)
  image: {
    rung: 1,
    motionClass: "tools",
    means: "a landscape photo: the sun rises over the mountain ridge",
    says: "The frame holds steady while the sun climbs into the sky and the mountain ridge glides the other way in calm parallax, its ends staying on the frame.",
    whyRung: "The photo's own parts act: the solid sun translates, and the ridge's peaks shift while its 45-degree slopes are re-solved against the frame so both ends stay welded to it at full stroke weight (L-33).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [frame, sun, ridge] = [...c.children];
      if (!frame || !sun || !ridge) return;

      // One-shot rhythm: rise by 200 ms, breathe to 360 ms, settle home by 640 ms.
      const p = (ms) => {
        if (ms <= 0) return 0;
        if (ms < 200) return EASES.out(ms / 200);
        if (ms < 360) return 1;
        if (ms < 640) return 1 - EASES.inOut((ms - 360) / 280);
        return 0;
      };

      // Sun: the solid disc climbs up and a little right into open sky (stays >= 1.2u off the frame).
      const sunG = wrapPart(sun, [0, 0]);
      ctx.track(sunG, { x: (ms) => 1.2 * p(ms), y: (ms) => -1.6 * p(ms) }, 720);

      // Ridge: read its vertices; shift the interior peaks/valleys by dx and re-solve the two end
      // slopes against the frame (left wall, and the rounded corner the right slope lands on).
      const nums = (ridge.getAttribute("d") || "").match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
      const pts = [];
      let cmd = "";
      let cx = 0, cy = 0;
      for (let i = 0; i < nums.length; ) {
        if (/[a-zA-Z]/.test(nums[i])) { cmd = nums[i++]; continue; }
        const x = Number(nums[i++]);
        const y = Number(nums[i++]);
        if (cmd === "M" || cmd === "L") { cx = x; cy = y; if (cmd === "M") cmd = "L"; }
        else if (cmd === "m" || cmd === "l") { cx += x; cy += y; if (cmd === "m") cmd = "l"; }
        else { pts.length = 0; break; }
        pts.push([cx, cy]);
      }
      if (pts.length < 3) return;
      const fb = frame.getBBox();
      const rx = Number(frame.getAttribute("rx")) || 0;
      const first = pts[0];
      const last = pts[pts.length - 1];
      const inner = pts.slice(1, -1);
      const restD = ridge.getAttribute("d");
      // Ray from point q along direction (ux, uy) meets the frame outline: straight wall or corner arc.
      const meetFrame = (q, ux, uy) => {
        const right = fb.x + fb.width, bottom = fb.y + fb.height, left = fb.x;
        if (ux < 0) {
          const t = (q[0] - left) / -ux;
          return [left, q[1] + uy * t];
        }
        const ccx = right - rx, ccy = bottom - rx;
        const ox = q[0] - ccx, oy = q[1] - ccy;
        const B = ox * ux + oy * uy;
        const C = ox * ox + oy * oy - rx * rx;
        const disc = B * B - C;
        const t = -B + Math.sqrt(Math.max(0, disc));
        const hit = [q[0] + ux * t, q[1] + uy * t];
        if (hit[0] <= ccx || hit[1] <= ccy) {
          // lands on a straight wall instead of the arc
          const tw = Math.min((right - q[0]) / ux, (bottom - q[1]) / uy);
          return [q[0] + ux * tw, q[1] + uy * tw];
        }
        return hit;
      };
      const dirOf = (from, to) => {
        const L = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        return [(to[0] - from[0]) / L, (to[1] - from[1]) / L];
      };
      const leftDir = dirOf(inner[0], first);
      const rightDir = dirOf(inner[inner.length - 1], last);
      const f = (n) => n.toFixed(3);

      ctx.morph({
        duration: 720,
        onUpdate(_, ms) {
          const k = p(ms);
          if (k <= 0) {
            ridge.setAttribute("d", restD);
            return;
          }
          const dx = -1.0 * k; // ridge glides left, against the sun (parallax)
          const moved = inner.map(([x, y]) => [x + dx, y]);
          const a = meetFrame(moved[0], leftDir[0], leftDir[1]);
          const z = meetFrame(moved[moved.length - 1], rightDir[0], rightDir[1]);
          ridge.setAttribute("d", `M${f(a[0])} ${f(a[1])}` + moved.map(([x, y]) => `L${f(x)} ${f(y)}`).join("") + `L${f(z[0])} ${f(z[1])}`);
        },
      });
    },
  },
  },

  ...{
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
  },

  ...{
  pause: {
    rung: 1,
    motionClass: "tools",
    means: "a pause button: two brakes grip and hold",
    says: "The left bar closes in, the right answers a moment later. Both lock, then ease apart and settle.",
    whyRung: "The two existing bars can close the gap without touching. At full grip 2.5u of white remain.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const [left, right] = shapeContainer(svg).querySelectorAll("rect");
      if (!left || !right) throw new Error("Expected two pause bars");
      const grip = (dx, delay) => keys([
        [delay, 0], [180 + delay, dx], [360, dx], [550, -0.25 * dx], [680, 0],
      ], "inOut");
      ctx.track(wrapPart(left), { x: grip(0.75, 0) }, 680);
      ctx.track(wrapPart(right), { x: grip(-0.75, 40) }, 680);
    },
  },
  },

  ...{
  // 101. pen-tool (upright nib draws a curve from its own tip (12, 21.5); curve holds while nib returns — L-34, L-45)
  "pen-tool": {
    rung: 2,
    motionClass: "tools",
    means: "a vector pen nib: it drafts a smooth curve from its tip",
    says: "The nib steps left, touches down, and draws a smooth curve left-to-right straight from its tip, then lifts back home while the curve stays.",
    whyRung: "A drafting tool moves as it draws (L-34): ink leaves the nib's own tip only while it is in contact, and the drafted curve stays while hovered (L-45).",
    holds: true,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const nibParts = [...c.children];
      // Tip = the lowest point of the nib, read from the glyph: y 21.5 on the 24 px master, y 22 on the 16 px one.
      const TIP = nibParts.map((el) => extremePoint(el, (_x, y) => y)).filter(Boolean).sort((p, q) => q[1] - p[1])[0];
      if (!TIP) return;
      const nibGroup = wrapPart(nibParts, [0, 0]);

      const curve = addExtra(c, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      c.insertBefore(curve, nibGroup);

      // Drawn curve: a 6u bowl under the tip whose raised ends show beside the nib at rest; only
      // the tip itself touches it, and the ink stays inside the viewBox (y <= 23.9, x 8..16).
      const curvePoint = (s) => [TIP[0] - 3 + 6 * s, TIP[1] - 0.2 + 1.1 * Math.sin(Math.PI * s)];
      const START = curvePoint(0);
      const END = curvePoint(1);

      ctx.morph({
        duration: 640,
        onUpdate(_, ms) {
          let tx = TIP[0];
          let ty = TIP[1];
          let rot = 0;
          let drawS = 0;
          if (ms < 170) {
            // approach: nib lifts slightly and steps left to the start of the stroke (no ink)
            const k = EASES.inOut(ms / 170);
            tx = lerp(TIP[0], START[0], k);
            ty = lerp(TIP[1], START[1], k) - 0.6 * Math.sin(Math.PI * k);
            rot = -3 * Math.sin(Math.PI * k);
          } else if (ms < 460) {
            // contact: the tip draws the curve; ink grows exactly to the tip
            const s = EASES.inOut((ms - 170) / 290);
            [tx, ty] = curvePoint(s);
            rot = 4 * Math.sin(Math.PI * s);
            drawS = s;
          } else if (ms < 475) {
            [tx, ty] = END;
            drawS = 1;
          } else {
            // lift off and glide home; the curve stays
            const k = EASES.inOut(Math.min(1, (ms - 475) / 165));
            tx = lerp(END[0], TIP[0], k);
            ty = lerp(END[1], TIP[1], k) - 0.8 * Math.sin(Math.PI * k);
            rot = -3 * Math.sin(Math.PI * k);
            drawS = 1;
          }

          nibGroup.setAttribute(
            "transform",
            `translate(${(tx - TIP[0]).toFixed(3)} ${(ty - TIP[1]).toFixed(3)}) rotate(${rot.toFixed(3)} ${TIP[0]} ${TIP[1]})`
          );

          const d = traceCurveD(curvePoint, drawS, 16);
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
  },

  ...{
  // 102. pencil (tip writes a baseline stroke while the barrel telescopes along its own axis, so the
  // whole pencil stays inside the frame — L-34, L-45)
  pencil: {
    rung: 2,
    motionClass: "tools",
    means: "a pencil: its tip writes a crisp line along the baseline",
    says: "The tip slides right along the baseline drawing an ink line behind it while the barrel leans in and shortens along its own axis; pencil and line hold while hovered.",
    whyRung: "Ink leaves the pencil's own tip 1:1 as it moves (L-34) and stays on hover (L-45). The pencil spans the whole diagonal, so instead of sliding out of frame its barrel telescopes along its axis (foreshortening as it tips toward the page) at constant stroke weight.",
    holds: true,
    duration: 420,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children].filter((el) => el.matches("path,line,polyline,rect,circle"));
      const body = kids[0];
      if (!body || typeof body.getTotalLength !== "function") return;

      // Geometry from the glyph itself: tip = furthest point toward bottom-left, cap = toward
      // top-right; the axis runs tip -> cap. Works for any 45-degree pencil drawing.
      const L = body.getTotalLength();
      let tip = null, cap = null, tipK = -Infinity, capK = Infinity;
      for (let i = 0; i <= 240; i++) {
        const p = body.getPointAtLength((L * i) / 240);
        const k = p.y - p.x;
        if (k > tipK) { tipK = k; tip = [p.x, p.y]; }
        if (k < capK) { capK = k; cap = [p.x, p.y]; }
      }
      const len = Math.hypot(cap[0] - tip[0], cap[1] - tip[1]);
      const ux = (cap[0] - tip[0]) / len, uy = (cap[1] - tip[1]) / len;
      const nx = -uy, ny = ux;
      const mid = [(tip[0] + cap[0]) / 2, (tip[1] + cap[1]) / 2];
      // Two half-planes across the barrel's middle (pure parallel barrel edges there), overlapping
      // by 2u so the seam never shows; each half carries its own clip as it moves.
      // half(o, +1): the tip side of the line at mid + o*u; half(o, -1): the cap side.
      const half = (o, side) => {
        const a = [mid[0] + ux * o, mid[1] + uy * o];
        const far = 40 * side;
        const pts = [
          [a[0] + nx * 40, a[1] + ny * 40],
          [a[0] - nx * 40, a[1] - ny * 40],
          [a[0] - nx * 40 - ux * far, a[1] - ny * 40 - uy * far],
          [a[0] + nx * 40 - ux * far, a[1] + ny * 40 - uy * far],
        ];
        return `M${pts.map((q) => q.map((v) => v.toFixed(3)).join(" ")).join("L")}Z`;
      };
      const tipClip = addClipPath(svg, half(1, 1));
      const capClip = addClipPath(svg, half(-1, -1));
      const tipClipPath = svg.querySelector(`#${tipClip} path`);
      const capClipPath = svg.querySelector(`#${capClip} path`);

      const makeHalf = (clipId, nodes) => {
        const mover = document.createElementNS(SVG_NS, "g");
        mover.dataset.fxPart = "true";
        const clipped = document.createElementNS(SVG_NS, "g");
        clipped.setAttribute("clip-path", `url(#${clipId})`);
        mover.appendChild(clipped);
        for (const n of nodes) clipped.appendChild(n);
        return mover;
      };
      const tipCopy = body.cloneNode(false);
      tipCopy.dataset.fxExtra = "true";
      const capHalf = makeHalf(capClip, []);
      c.insertBefore(capHalf, kids[0]);
      for (const k of kids) capHalf.firstChild.appendChild(k);
      const tipHalf = makeHalf(tipClip, [tipCopy]);
      c.appendChild(tipHalf);

      const line = addExtra(c, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      c.insertBefore(line, capHalf);

      // Tip half slides +A along x (stays on the baseline); cap half drops +A along y. Their
      // difference (A, -A) lies exactly on the 45-degree axis, so the barrel edges slide along
      // themselves: the pencil shortens by A*sqrt(2) without breaking or changing weight.
      // As the halves telescope by D = A*sqrt(2) along the axis, each clip edge recedes into its own
      // barrel (tip side 55%, cap side 45%) so neither half's barrel end ever pokes past the other's
      // cone or ferrule, and the two keep a constant 2u overlap in world space.
      const A = 5;
      const drive = (ms) => EASES.inOut(clamp01((ms - 20) / 330));

      ctx.morph({
        duration: 420,
        onUpdate(_, ms) {
          const s = drive(ms);
          const d = A * s;
          const D = d * Math.hypot(1, uy / ux);
          tipClipPath.setAttribute("d", half(1 - 0.55 * D, 1));
          capClipPath.setAttribute("d", half(-1 + 0.45 * D, -1));
          // (d, 0) - (0, dy) must be parallel to the axis (ux, uy): dy = -d * uy / ux (= d at 45 deg)
          tipHalf.setAttribute("transform", `translate(${d.toFixed(3)} 0)`);
          capHalf.setAttribute("transform", `translate(0 ${(-d * uy / ux).toFixed(3)})`);
          if (d > 0.02) {
            line.setAttribute("d", `M${tip[0].toFixed(3)} ${tip[1].toFixed(3)}H${(tip[0] + d).toFixed(3)}`);
            line.setAttribute("opacity", "1");
          } else {
            line.setAttribute("d", "");
            line.setAttribute("opacity", "0");
          }
        },
      });
    },
  },
  },

  ...{
  // 107. play (triangle launches forward as pure-flat ink sweeps left-to-right across its interior)
  play: {
    rung: 1,
    motionClass: "tools",
    means: "a play button: playback engages and advances forward",
    says: "The play triangle nudges forward as flat ink fills it from the back edge, pauses full at the peak, and springs home as the fill runs out ahead.",
    whyRung: "An immediate forward nudge (L-43) paired with a flat interior fill sweep tells playback engagement at a glance (L-59).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      animatePlayFill(svg, ctx, { select: (c) => c.querySelector("path"), travel: 1.6, duration: 720 });
    },
  },
  },

  ...{
  // 108. play-circle (matched sibling of play: outer ring holds steady while inner triangle launches with flat ink sweep)
  "play-circle": {
    rung: 1,
    motionClass: "tools",
    means: "a framed play button: playback engages inside the ring",
    says: "The outer ring holds steady while the inner play triangle nudges right, fills with flat ink from its back edge, and springs home as the fill runs out ahead.",
    whyRung: "Matches play sibling exactly (L-47) with zero wrong-way wind-up (L-43) while holding the frame steady (L-30).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      animatePlayFill(svg, ctx, { select: (c) => c.children[0], travel: 1.6, duration: 720 });
    },
  },
  },

  ...{
  // 119. search (lens scans across a line of content, pivoting from the hand that holds the handle)
  search: {
    rung: 1,
    motionClass: "tools",
    means: "a magnifying glass: it scans to look closer",
    says: "Held by its handle, the lens sweeps left across the content, pauses, glides back past rest to the right, and settles: a scanning look.",
    whyRung: "A magnifier is moved by the hand on its handle; pivoting the whole glass about the handle's end keeps the hand still and the lens doing the looking (no added marks, no roaming out of frame).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      const lens = kids.find((el) => el.tagName.toLowerCase() === "circle");
      const handle = kids.find((el) => el.tagName.toLowerCase() === "path");
      if (!lens || !handle) return;
      // Pivot = the handle end farthest from the lens centre, read from the glyph's own geometry.
      const lx = Number(lens.getAttribute("cx"));
      const ly = Number(lens.getAttribute("cy"));
      const L = handle.getTotalLength();
      const p0 = handle.getPointAtLength(0);
      const p1 = handle.getPointAtLength(L);
      const far = Math.hypot(p0.x - lx, p0.y - ly) > Math.hypot(p1.x - lx, p1.y - ly) ? p0 : p1;
      const glass = document.createElementNS(SVG_NS, "g");
      glass.dataset.fxPart = "true";
      c.insertBefore(glass, kids[0]);
      for (const k of kids) glass.appendChild(k);
      const scan = keys(
        [
          [0, 0],
          [170, -5],
          [290, -5],
          [470, 3.5],
          [540, 3.5],
          [720, 0],
          [760, 0],
        ],
        "inOut"
      );
      ctx.morph({
        duration: 760,
        onUpdate(_u, ms) {
          const r = scan(ms);
          glass.setAttribute("transform", Math.abs(r) < 1e-3 ? "" : `rotate(${r.toFixed(2)} ${far.x.toFixed(2)} ${far.y.toFixed(2)})`);
        },
      });
    },
  },
  },

  ...{
  // 134. square-pen (pad holds; the pen dips and writes a short held line inside the box — L-34, L-45)
  "square-pen": {
    rung: 2,
    motionClass: "tools",
    means: "a compose pad: the pencil writes a line inside the box",
    says: "The box holds steady while the pen dips, writes a short ink line from its tip inside the box, and glides home; the line stays while hovered.",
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

      // Exact pen nib tip at rest is (8.0, 16.0). The pad never moves; the nib dips to the start
      // of a short underline inside the box, writes it left-to-right with a light tilt (the shaft
      // stays clear of the frame), and glides home; the line stays while hovered.
      const tip0 = [8.0, 16.0];
      const linePoint = (s) => [lerp(6.6, 9.75, s), 17.2 - 0.15 * Math.sin(2 * Math.PI * s)];

      ctx.morph({
        duration: 640,
        onUpdate(_, ms) {
          let tx = tip0[0];
          let ty = tip0[1];
          let rot = 0;
          let drawS = 0;

          if (ms < 110) {
            const k = EASES.inOut(ms / 110);
            const [sx, sy] = linePoint(0);
            tx = lerp(tip0[0], sx, k);
            ty = lerp(tip0[1], sy, k) - 0.5 * Math.sin(Math.PI * k);
            rot = lerp(0, -1, k);
          } else if (ms < 400) {
            const s = EASES.inOut((ms - 110) / 290);
            [tx, ty] = linePoint(s);
            rot = lerp(-1, -7, s);
            drawS = s;
          } else {
            const k = EASES.inOut(Math.min(1, (ms - 400) / 240));
            const [ex, ey] = linePoint(1);
            tx = lerp(ex, tip0[0], k);
            ty = lerp(ey, tip0[1], k) - 0.6 * Math.sin(Math.PI * k);
            rot = lerp(-7, 0, k);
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
  },

  ...{
  // 151. wand-2 (wand flicks from handle; 3 sparkles push outward and turn 90° onto rest in cascade — L-52)
  "wand-2": {
    rung: 1,
    motionClass: "tools",
    means: "a magic wand: it flicks and casts three sparkles",
    says: "The wand flicks from its handle while the three sparkles push outward and twinkle a crisp quarter turn in cascade.",
    whyRung: "Wand drives first; each exploded sparkle answers on its own staggered spring and outward breath (L-52), in full ink throughout.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      // Snapshot the exploded subpaths before wrapping: [0] wand body, [1] separator band,
      // [2,3] sparkle (5,4.5), [4,5] sparkle (20,4), [6,7] sparkle (20,19).
      const parts = explodePath(path);
      if (parts.length < 8) return;
      const centerOf = (a, b) => {
        const A = a.getBBox();
        const B = b.getBBox();
        const x0 = Math.min(A.x, B.x), y0 = Math.min(A.y, B.y);
        const x1 = Math.max(A.x + A.width, B.x + B.width), y1 = Math.max(A.y + A.height, B.y + B.height);
        return [(x0 + x1) / 2, (y0 + y1) / 2];
      };
      const wand = wrapPart([parts[0], parts[1]], [4.5, 20.5]);
      const sparks = [
        [parts[2], parts[3]],
        [parts[4], parts[5]],
        [parts[6], parts[7]],
      ].map((pair) => wrapPart(pair, centerOf(...pair)));

      // Driver: crisp cast flick from the handle, brief apex breath, small forward follow-through
      ctx.track(
        wand,
        {
          rotate: keys(
            [
              [0, 0],
              [165, -14],
              [235, -13],
              [400, 4],
              [560, -1],
              [700, 0],
            ],
            "out"
          ),
        },
        780
      );

      // Driven: each sparkle pushes a little outward and turns 90° onto its exact 4-fold rest,
      // fully landed (within) before the clock ends so the last frame is the static glyph.
      const bursts = [
        { dx: -0.7, dy: -0.65, at: 95 },
        { dx: 0.55, dy: -0.65, at: 185 },
        { dx: 0.6, dy: 0.65, at: 275 },
      ];
      bursts.forEach(({ dx, dy, at }, i) => {
        ctx.track(
          sparks[i],
          {
            x: breathe(dx, { at, out: 140, hold: 100, back: 220 }),
            y: breathe(dy, { at, out: 140, hold: 100, back: 220 }),
            rotate: settle(90, { from: 0, at, spring: SPRINGS.brisk, within: 780 - 40 - at }),
          },
          780
        );
      });
    },
  },
  },
};
