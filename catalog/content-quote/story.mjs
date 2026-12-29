export default {
  // 37. content-quote (quote rule holds whole; two lines write left to right at matched pen speed)
  "content-quote": {
    rung: 3,
    motionClass: "drawing",
    means: "a pull quote: quoted lines write out beside the vertical rule",
    says: "The vertical quote rule holds steady while the two text lines write left to right at matched pace and settle calmly.",
    whyRung: "Writing lines beside the anchored rule is the act of quoting; matched pen velocity keeps both lines balanced (L-12, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      // paths[1] length 12 (370ms), paths[2] length 8 (270ms, delayed 195ms so paths[1] is >50% drawn)
      ctx.draw(paths[1], { duration: 380, delay: 0, mode: "retract-draw", ease: "draw" });
      ctx.draw(paths[2], { duration: 300, delay: 195, mode: "retract-draw", ease: "draw" });
    },
  },
}
