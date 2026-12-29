export default {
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
}
