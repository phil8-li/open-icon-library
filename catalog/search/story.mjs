export default {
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
}
