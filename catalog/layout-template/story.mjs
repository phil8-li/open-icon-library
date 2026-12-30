export default {
  // 73. layout-template (sidebar divider glides right to adjust pane width, zero wind-up)
  "layout-template": {
    rung: 1,
    motionClass: "containers",
    means: "a page layout: its sidebar pane adjusts width",
    says: "The frame holds while the sidebar divider glides right and the header rule drops a little 45 ms later, pausing at the new layout before both spring home.",
    whyRung: "Changing a template moves its own rules: the divider drives, the header answers, and the divider's top end stays welded to it in every frame.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const parts = explodePath(svg.querySelector("path"));
      const header = parts.find((el) => el.getBBox().height < 0.01);
      const divider = parts.find((el) => el.getBBox().width < 0.01);
      if (!header || !divider) return;
      const [h, v] = [header.getBBox(), divider.getBBox()];
      const rest = [header.getAttribute("d"), divider.getAttribute("d")];
      const slide = lunge(3.6, { anticipate: 0, out: 230, hold: 140, ease: "inOut", spring: SPRINGS.home });
      const drop = lunge(1.6, { at: 45, anticipate: 0, out: 210, hold: 120, ease: "inOut", spring: SPRINGS.home });
      ctx.morph({
        duration: 760,
        onUpdate(_u, ms) {
          const [x, y] = [v.x + slide(ms), h.y + drop(ms)];
          const still = ms === 0 || ms >= 740;
          header.setAttribute("d", still ? rest[0] : `M${h.x} ${f2(y)}H${h.x + h.width}`);
          divider.setAttribute("d", still ? rest[1] : `M${f2(x)} ${f2(y)}V${v.y + v.height}`);
        },
      });
    },
  },
}
