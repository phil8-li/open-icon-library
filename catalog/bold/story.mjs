export default {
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
}
