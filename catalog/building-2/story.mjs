export default {
  // 17. building-2 — lobby door and 4 exact window bays light up cleanly floor-by-floor bottom to top, holding on hover
  "building-2": {
    rung: 2,
    motionClass: "signals",
    means: "an office building: its floors light up",
    says: "The tower holds firm while the ground lobby and upper window bays brighten floor by floor from bottom to top and stay lit on hover.",
    whyRung: "A building has no moving parts; lighting exact lobby and window bays bottom-to-top conveys occupancy in flat ink (L-14).",
    holds: true,
    duration: 460,
    animate(svg, ctx) {
      // Exact window strokes in SVG are at (8.5, 11), (15.5, 11), (8.5, 6.5), (15.5, 6.5); door interior is x=10..14, y=16.8..21
      const lobbyClip = addClipRect(svg, 9.8, 16.6, 4.4, 4.6, 1.4);
      const lobbyGroup = addExtra(svg, "g", { "clip-path": `url(#${lobbyClip})` });
      const lobbyFill = addExtra(lobbyGroup, "rect", {
        x: "9.8",
        y: "16.6",
        width: "4.4",
        height: "4.6",
        fill: "currentColor",
        stroke: "none",
      });
      ctx.waapi(
        lobbyFill,
        [
          { offset: 0, transform: "translate(0px, 4.8px)", opacity: 0 },
          { offset: 0.25, opacity: 1 },
          { offset: 1, transform: "translate(0px, 0px)", opacity: 1 },
        ],
        { duration: 200, delay: 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );

      const baySpecs = [
        { cx: 8.5, cy: 11, delay: 95 },
        { cx: 15.5, cy: 11, delay: 140 },
        { cx: 8.5, cy: 6.5, delay: 220 },
        { cx: 15.5, cy: 6.5, delay: 265 },
      ];
      for (const b of baySpecs) {
        const bx = b.cx - 1.6;
        const by = b.cy - 1.2;
        const clip = addClipRect(svg, bx, by, 3.2, 2.4, 0.6);
        const grp = addExtra(svg, "g", { "clip-path": `url(#${clip})` });
        const pane = addExtra(grp, "rect", {
          x: bx.toFixed(2),
          y: by.toFixed(2),
          width: "3.2",
          height: "2.4",
          rx: "0.6",
          fill: "currentColor",
          stroke: "none",
        });
        ctx.waapi(
          pane,
          [
            { offset: 0, transform: "translate(0px, 2.6px)", opacity: 0 },
            { offset: 0.25, opacity: 1 },
            { offset: 1, transform: "translate(0px, 0px)", opacity: 1 },
          ],
          { duration: 190, delay: b.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
        );
      }
    },
  },
}
