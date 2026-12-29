export default {
  // 84. menu (3 bars open into a tiered navigation drawer hierarchy and hold open on hover)
  menu: {
    rung: 1,
    motionClass: "containers",
    means: "a menu icon: a tiered navigation drawer opens",
    says: "The three bars glide slightly right and tier into a staggered menu-list hierarchy, staying open while hovered.",
    whyRung: "Opening into a left-aligned tiered list distinguishes a real menu drawer from a generic row wave (L-39, L-62).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const bars = explodePath(svg.querySelector("path"));
      if (bars.length < 3) return;
      const ys = [6, 12, 18];
      const targetLen = [16, 10.5, 13.5];
      const delays = [0, 35, 70];
      const tracks = delays.map((at) => settle(1, { from: 0, at, spring: SPRINGS.firm, within: 260 }));

      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          for (let i = 0; i < 3; i++) {
            const k = Math.max(0, tracks[i](ms));
            const x1 = lerp(4, 5.4, k);
            const len = lerp(16, targetLen[i], k);
            bars[i].setAttribute("d", `M${x1.toFixed(2)} ${ys[i]}h${len.toFixed(2)}`);
          }
        },
      });
    },
  },
}
