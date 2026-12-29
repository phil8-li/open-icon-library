export default {
  // 127. smartphone — incoming notification pill drops into the screen with a crisp haptic buzz and side vibration ticks (L-52, L-61)
  smartphone: {
    rung: 2,
    motionClass: "signals",
    means: "a smartphone: it buzzes with an incoming notification",
    says: "The handset gives a brief haptic buzz with crisp side ticks as a flat notification pill slides down inside the screen, pauses, and retracts.",
    whyRung: "Replaces rigid whole-glyph wobbling with a real screen notification pill plus separate haptic marks (L-52, L-59, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const body = wrapWhole(svg, [12, 12]);

      // Brief, tight horizontal haptic buzz on arrival
      ctx.track(
        body,
        {
          x: swing({ peak: 0.9, period: 115, decay: 0.48, cycles: 2.5, at: 0 }),
        },
        840
      );

      // Clipped flat notification pill slides down inside the screen cavity (x=7..17, y=6.6..17.4)
      const screenClip = addClipRect(svg, 7, 6.6, 10, 10.8, 1.5);
      const pillGroup = addExtra(svg, "g", { "clip-path": `url(#${screenClip})` });
      const pill = addExtra(pillGroup, "rect", {
        x: "8.2",
        y: "8.0",
        width: "7.6",
        height: "2.4",
        rx: "1.2",
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      pill.style.transformBox = "view-box";
      pill.style.transformOrigin = "12px 9.2px";
      ctx.track(
        pill,
        {
          y: keys([[0, -3.2], [70, -3.2], [230, 0], [560, 0], [740, -3.2], [840, -3.2]], "soft"),
          opacity: keys([[0, 0], [70, 0], [160, 1], [560, 1], [720, 0], [840, 0]], "soft"),
        },
        840
      );

      // Separate flat haptic vibration arcs on left & right flanks (L-52)
      const ticks = [
        "M2.6 8.6 A4.8 4.8 0 0 0 2.6 13.4",
        "M21.4 8.6 A4.8 4.8 0 0 1 21.4 13.4",
      ];
      for (const d of ticks) {
        const arc = addExtra(svg, "path", {
          d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.5",
          "stroke-linecap": "round",
          opacity: "0",
        });
        ctx.waapi(
          arc,
          [
            { offset: 0, opacity: 0 },
            { offset: 0.22, opacity: 1 },
            { offset: 0.55, opacity: 0.3 },
            { offset: 0.78, opacity: 0.9 },
            { offset: 1, opacity: 0 },
          ],
          { duration: 420, delay: 10, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    },
  },
}
