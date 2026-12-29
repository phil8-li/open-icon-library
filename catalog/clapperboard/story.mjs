export default {
  // 30. clapperboard (hinged arm lifts 10° as the board dips in phase, claps shut with one small rebound)
  clapperboard: {
    rung: 1,
    motionClass: "tools",
    means: "a clapperboard: the hinged striped arm opens and claps shut",
    says: "The striped clapper arm lifts 10 degrees on its left hinge as the board dips, pauses, claps shut with one small rebound.",
    whyRung: "Exact vector separation avoids clip-edge stroke slicing (L-33); the whole board dips in phase with the opening so the raised arm stays inside the frame.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const origChildren = [...svg.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      for (const ch of origChildren) ch.style.opacity = "0";

      // Exact bottom slate (y=9..21, rx=2.5 bottom corners, sealed horizontal top seam)
      const slateGroup = addExtra(svg, "g");
      slateGroup.dataset.fxPart = "true";
      slateGroup.style.transformBox = "view-box";
      slateGroup.style.transformOrigin = "12px 15px";
      addExtra(slateGroup, "path", {
        d: "M2.5 9H21.5V18.5A2.5 2.5 0 0 1 19 21H5A2.5 2.5 0 0 1 2.5 18.5Z",
        fill: "none",
        stroke: "currentColor",
      });

      // Exact hinged striped top clapper arm pivoting around its left hinge [2.5, 9]
      const clapperGroup = addExtra(svg, "g");
      clapperGroup.dataset.fxPart = "true";
      clapperGroup.style.transformBox = "view-box";
      clapperGroup.style.transformOrigin = "2.5px 9px";
      addExtra(clapperGroup, "path", {
        d: "M2.5 9V5.5A2.5 2.5 0 0 1 5 3H19A2.5 2.5 0 0 1 21.5 5.5V9Z",
        fill: "none",
        stroke: "currentColor",
      });
      addExtra(clapperGroup, "path", {
        d: "M8 3L11 9M16 3L19 9",
        fill: "none",
        stroke: "currentColor",
      });

      // Open: arm lifts to -10° by 190 ms while both parts dip 1.4u in phase (keeps the raised
      // corner inside the frame). Hold to 310 ms. Clap: the arm accelerates shut by 455 ms as the
      // dip is undone, then one small -2° rebound settles by 580 ms.
      const OPEN_END = 190;
      const HOLD_END = 310;
      const CLAP = 455;
      const angle = (ms) => {
        if (ms <= 0) return 0;
        if (ms < OPEN_END) return -10 * EASES.out(ms / OPEN_END);
        if (ms < HOLD_END) return -10;
        if (ms < CLAP) {
          const u = (ms - HOLD_END) / (CLAP - HOLD_END);
          return -10 * (1 - u * u * (0.4 + 0.6 * u));
        }
        if (ms < 580) return -2 * Math.sin((Math.PI * (ms - CLAP)) / 125);
        return 0;
      };
      const dip = (ms) => {
        if (ms <= 0) return 0;
        if (ms < OPEN_END) return 1.4 * EASES.out(ms / OPEN_END);
        if (ms < HOLD_END) return 1.4;
        if (ms < CLAP) return 1.4 * (1 - EASES.inOut((ms - HOLD_END) / (CLAP - HOLD_END)));
        return 0;
      };
      ctx.track(clapperGroup, { rotate: angle, y: dip }, 680);
      ctx.track(slateGroup, { y: dip }, 680);
    },
  },
}
