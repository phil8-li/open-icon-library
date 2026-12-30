export default {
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
}
