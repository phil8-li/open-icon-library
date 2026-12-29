export default {
  // 98. panel-top-open (chevron leads, divider pulls the header open — holds)
  "panel-top-open": {
    rung: 2,
    motionClass: "containers",
    means: "a top drawer panel: its header pulls open downward",
    says: "The chevron leads downward and the top divider follows 30 ms later, pulling the header open; it stays open while hovered.",
    whyRung: "Both the panel divider and its guiding chevron act together to open the top drawer (L-39, L-47, L-52).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const frame = c.children[0];
      const divider = c.children[1];
      const chev = c.children[2];
      if (!frame || !divider || !chev) return;

      // The divider carries the pull (no grey drawer shade): chevron leads 0.8u, divider follows 30 ms
      // later by 1.8u, leaving 1.5u of white between divider and chevron.
      const chevWrap = wrapPart(chev, [12, 15.5]);
      ctx.track(chevWrap, { y: go(0.8, { dur: 280, ease: "spring", spring: SPRINGS.firm }) }, 360);
      const y0 = divider.getBBox().y;
      const easeBar = settle(1, { from: 0, at: 30, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = Math.max(0, easeBar(ms));
          divider.setAttribute("d", `M3 ${lerp(y0, y0 + 1.8, k).toFixed(2)}h18`);
        },
      });
    },
  },
}
