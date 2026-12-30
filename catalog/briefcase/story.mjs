export default {
  // 15. briefcase (handle pulls taut seamlessly as the weighted case lifts and swings from its grip)
  briefcase: {
    rung: 1,
    motionClass: "tools",
    means: "a briefcase: lifted by its handle and swung in hand",
    says: "The top handle pulls gently taut as the weighted case lifts and swings from its grip to rest.",
    whyRung: "Exploding the handle subpath lets the grip pull taut while staying welded to the case as the body swings.",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const rect = svg.querySelector("rect");
      const path = svg.querySelector("path");
      if (!rect || !path) return;
      const parts = explodePath(path);
      const handle = parts[0];
      const whole = wrapPart([rect, ...parts], [12, 2]);

      ctx.track(
        whole,
        {
          // the case spans the full width (ink 1..23): lift 0.5u (+0.45u handle) and swing only +-3 deg about the
          // grip so the bottom corners stay inside the viewBox
          y: breathe(-0.5, { out: 170, hold: 150, back: 300 }),
          rotate: swing({ peak: 3, period: 360, decay: 0.44, cycles: 2, at: 30 }),
        },
        800
      );

      // Handle arch lifts slightly while its vertical legs stay seamlessly welded to y=6.5
      ctx.morph({
        duration: 780,
        onUpdate(u) {
          let lift = 0;
          if (u < 0.22) lift = EASES.out(u / 0.22);
          else if (u < 0.44) lift = 1;
          else if (u < 0.88) lift = 1 - EASES.inOut((u - 0.44) / 0.44);
          const h = 0.45 * lift;
          handle.setAttribute(
            "d",
            `M8 6.5V${(5 - h).toFixed(2)}c0-2 1-3 3-3h2c2 0 3 1 3 3V6.5`
          );
        },
      });
    },
  },
}
