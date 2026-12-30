export default {
  // 78. loader-circle (calm full 360° clockwise spin with graceful trailing-arc breath — L-40)
  "loader-circle": {
    rung: 1,
    motionClass: "rotational",
    means: "a loading ring: it spins smoothly clockwise in an orbital loop",
    says: "The open ring turns a calm 360 degrees clockwise while its trailing arc smoothly tucks and expands back to rest.",
    whyRung: "Rotation with gentle arc breathing reads unmistakably as a living spinner while preserving >=84% silhouette (L-40).",
    holds: false,
    duration: 900,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const arc = c.children[0];
      const whole = wrapWhole(svg, [12, 12]);
      ctx.track(whole, { rotate: calmTurn(360, 860, 0) }, 900);

      const L = arc && typeof arc.getTotalLength === "function" ? arc.getTotalLength() : 0;
      if (L > 0) {
        const tuckCurve = breathe(0.16 * L, {
          at: 0,
          out: 240,
          hold: 180,
          back: 380,
          outEase: "out",
          backEase: "inOut",
        });
        arc.style.strokeDasharray = `${L.toFixed(2)} ${(L + 4).toFixed(2)}`;
        ctx.morph({
          duration: 880,
          onUpdate(u, ms) {
            const tuck = u >= 0.96 ? 0 : tuckCurve(ms);
            arc.style.strokeDashoffset = tuck > 0.01 ? `${(-tuck).toFixed(2)}` : "0";
            if (u >= 1) {
              arc.style.strokeDasharray = "";
              arc.style.strokeDashoffset = "";
            }
          },
        });
      }
    },
  },
}
