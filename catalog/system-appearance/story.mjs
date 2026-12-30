export default {
  // 173. system-appearance (20x20 monitor: pure-flat high-contrast half-screen Light/Dark split sweeps in and holds)
  "system-appearance": {
    rung: 2,
    motionClass: "containers",
    means: "a system appearance monitor: light and dark halves split the display",
    says: "A crisp solid flat ink curtain sweeps halfway across the clipped monitor screen to form a high-contrast light/dark split while hovered.",
    whyRung: "A pure-flat solid half-screen split unmistakably reads as system light/dark appearance at 20px (L-39, L-59, L-60).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const screen = svg.querySelector("rect");
      if (!screen) return;
      const clipId = addClipRect(svg, 2.5, 4, 15, 10, 2);
      const shade = addExtra(svg, "rect", {
        x: "17.5",
        y: "4",
        width: "8",
        height: "10",
        fill: "currentColor",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      svg.insertBefore(shade, screen);

      const easeSplit = settle(1, { from: 0, spring: SPRINGS.firm, within: 360 });
      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = Math.max(0, easeSplit(ms));
          shade.setAttribute("x", lerp(17.5, 10.0, k).toFixed(2));
        },
      });
    },
  },
}
