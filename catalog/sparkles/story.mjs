export default {
  // 132. sparkles — three stars twinkle in staggered bursts with pure-flat pin-glints in the open corners (L-56, L-61)
  sparkles: {
    rung: 1,
    motionClass: "signals",
    means: "sparkles: stars twinkle in staggered bursts",
    says: "The big star tilts 14 degrees, the small star answers 85 ms later the other way, then the plus glint turns, each pausing and swinging back to rest.",
    whyRung: "Each sparkle twinkles with its own small reversible turn in a staggered cascade; full ink throughout, no added marks, and every part lands exactly on its rest pose.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const paths = [...c.querySelectorAll("path")];
      if (!paths.length) return;
      const stars = subpathCount(paths[0]) > 1 ? explodePath(paths[0]) : [paths[0]];
      const parts = [...stars, ...paths.slice(1)];
      const plan = [
        { deg: 14, at: 0 },
        { deg: -18, at: 85 },
        { deg: 25, at: 170 },
      ];
      parts.slice(0, 3).forEach((el, i) => {
        const b = el.getBBox();
        const g = wrapPart(el, [b.x + b.width / 2, b.y + b.height / 2]);
        const { deg, at } = plan[i];
        ctx.track(g, { rotate: timeline([[0, 0], [at, 0], [at + 160, deg, "out"], [at + 220, deg], [at + 440, 0, "inOut"]]) }, 640);
      });
    },
  },
}
