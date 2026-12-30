export default {
  // 152. wifi-off — diagonal slash slices through while signal tiers lose connection ring-by-ring outer to inner
  "wifi-off": {
    rung: 3,
    motionClass: "signals",
    means: "offline wifi: a diagonal slash severs the signal",
    says: "The diagonal slash strokes cleanly across while the signal arcs dim tier by tier from outer ring to inner ring and recover.",
    whyRung: "Drawing the slash while extinguishing arcs outer-to-inner physically tells the signal being cut off.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // kids: 0=dot, 1=inner, 2=midL, 3=midR, 4=outerL, 5=outerR, 6=slash
      const slash = kids[kids.length - 1];
      ctx.draw(slash, { duration: 640, mode: "retract-draw", ease: "draw" });

      const tiers = [
        { els: [kids[4], kids[5]], delay: 90 },  // outer arcs first
        { els: [kids[2], kids[3]], delay: 175 }, // middle arcs second
        { els: [kids[1]], delay: 255 },          // inner arc third
      ];
      for (const tier of tiers) {
        for (const el of tier.els) {
          if (!el) continue;
          ctx.waapi(
            el,
            [
              { offset: 0, opacity: 1 },
              { offset: 0.25, opacity: 0.26 },
              { offset: 0.68, opacity: 0.26 },
              { offset: 1, opacity: 1 },
            ],
            { duration: 540, delay: tier.delay, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
          );
        }
      }
    },
  },
}
