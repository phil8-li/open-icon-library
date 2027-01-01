export default {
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
}
