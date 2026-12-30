export default {
  // 27. circle-help (lifebuoy — 4-fold symmetric 90° turn with gentle buoyant water swell)
  "circle-help": {
    rung: 1,
    motionClass: "rotational",
    means: "a lifebuoy: it floats on water and turns calmly",
    says: "The lifebuoy turns 90 degrees clockwise onto its exact 4-fold silhouette while floating on a gentle water swell.",
    whyRung: "Its four rope straps rotate cleanly onto 4-fold symmetry while a gentle vertical swell expresses buoyancy.",
    holds: false,
    duration: 860,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // Outer ring (0) and inner ring (5) stay concentric; 4 diagonal straps (1..4) turn 90°
      const straps = wrapPart(kids.slice(1, 5), [12, 12]);
      const whole = wrapWhole(svg, [12, 12]);
      ctx.track(
        straps,
        { rotate: settle(90, { from: 0, spring: { freq: 1.55, zeta: 0.78 }, within: 820 }) },
        860
      );
      ctx.track(
        whole,
        { y: swing({ peak: 0.75, period: 520, decay: 0.45, cycles: 1.5 }) },
        860
      );
    },
  },
}
