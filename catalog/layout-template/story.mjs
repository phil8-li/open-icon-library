export default {
  // 73. layout-template (sidebar divider glides right to adjust pane width, zero wind-up)
  "layout-template": {
    rung: 1,
    motionClass: "containers",
    means: "a page layout: its sidebar pane adjusts width",
    says: "The outer frame and header hold while the sidebar divider glides right, pauses at the wider pane, and springs home.",
    whyRung: "Matches columns-2 sibling class along its resize axis (L-47, L-61).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const [, sidebarLine] = explodePath(svg.querySelector("path"));
      const part = wrapPart(sidebarLine, [9, 15]);
      ctx.track(
        part,
        { x: lunge(3.8, { anticipate: 0, out: 200, hold: 180, ease: "out", spring: SPRINGS.home }) },
        800
      );
    },
  },
}
