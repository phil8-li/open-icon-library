export default {
  // 85. message-circle — 3 typing dots spring sequentially into the bubble center and stay while hovered (L-14)
  "message-circle": {
    rung: 2,
    motionClass: "signals",
    means: "a chat bubble: a reply is being typed",
    says: "Three typing dots spring cleanly into place left to right inside the speech bubble and stay while hovered.",
    whyRung: "Empty speech bubble gains spring-settled typing dots that hold while hovered (L-14).",
    holds: true,
    duration: 460,
    animate(svg, ctx) {
      [8.0, 11.8, 15.6].forEach((cx, idx) => {
        const dot = addExtra(svg, "circle", {
          cx,
          cy: "11.5",
          r: "1.2",
          fill: "currentColor",
          stroke: "none",
          opacity: "0",
        });
        dot.style.transformBox = "view-box";
        dot.style.transformOrigin = `${cx}px 11.5px`;
        const at = idx * 80;
        ctx.track(
          dot,
          {
            y: settle(0, { from: 2.2, at, spring: SPRINGS.brisk }),
            opacity: keys([[at, 0], [at + 95, 1], [460, 1]], "out"),
          },
          460
        );
      });
    },
  },
}
