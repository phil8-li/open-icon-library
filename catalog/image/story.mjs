export default {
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
}
