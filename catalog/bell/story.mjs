export default {
  // 9. bell — 2-body coupled pendulum: clapper swings first on its own shorter period and drives the heavier bell shell 55ms later (L-52)
  bell: {
    rung: 1,
    motionClass: "signals",
    means: "a bell: its clapper strikes the shell to ring",
    says: "The clapper launches first on a brisk spring and drives the heavier bell shell 55 ms later, swinging slightly out of phase before both settle.",
    whyRung: "Two coupled physical pendulums: driver first on a shorter period, driven shell second from its crown pivot (L-52).",
    holds: false,
    duration: 940,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      // paths[0] = clapper arc at y=21..22; paths[1] = bell shell crowned at (12, 2.5)
      const clapper = wrapPart(paths[0], [12, 12]);
      const shell = wrapPart(paths[1], [12, 2.5]);

      // Clapper leads right (-deg swings hanging tip right), brisker natural period (240 ms) than the shell (340 ms)
      ctx.track(
        clapper,
        {
          rotate: swing({ peak: -14, period: 240, decay: 0.54, cycles: 3.0, at: 0 }),
          x: swing({ peak: 0.6, period: 240, decay: 0.54, cycles: 3.0, at: 0 }),
        },
        940
      );

      // Shell answers 55ms later from crown pivot on a heavier, slower natural period (310ms)
      ctx.track(
        shell,
        {
          // -9° keeps the swept rim inside the viewBox (-16° left it 1.4u outside at 120 ms)
          rotate: swing({ peak: -9, period: 340, decay: 0.5, cycles: 2.5, at: 55 }),
        },
        940
      );
    },
  },
}
