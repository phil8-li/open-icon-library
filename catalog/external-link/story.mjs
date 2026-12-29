export default {
  // 45. external-link (window frame holds steady; diagonal arrow reaches out up-right)
  "external-link": {
    rung: 1,
    motionClass: "directional",
    means: "an external link: the arrow exits the window frame",
    says: "The window frame holds steady while the arrow reaches diagonally out up-right, holds a short breath, and springs home.",
    whyRung: "Frame holds completely still while the arrow leads out along its diagonal with the shaft trailing and zero wind-up.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [head, shaft] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!head || !shaft) return;
      const L = shaft.getTotalLength();
      const p0 = shaft.getPointAtLength(0);
      const p1 = shaft.getPointAtLength(L);
      const [outer, inner] = p0.y < p1.y ? [p0, p1] : [p1, p0];
      // Head corner at (20.5,3.5) (ink to 21.5 / 2.5): 1.3u per axis keeps it inside the viewBox.
      const { tip, tail } = followPair(1.3, { out: 165, hold: 155, lag: 28 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          head.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(dTip)}px, ${f2(-dTip)}px)`;
          shaft.setAttribute("d", `M${f2(outer.x + dTip)} ${f2(outer.y - dTip)} L${f2(inner.x + dTail)} ${f2(inner.y - dTail)}`);
        },
      });
    },
  },
}
