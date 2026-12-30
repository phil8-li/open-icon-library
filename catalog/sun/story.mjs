export default {
  // 137. sun (CROWN JEWEL — radiant pure-flat solar corona bloom + serene 45° symmetric ray turn with apex breath)
  sun: {
    rung: 1,
    motionClass: "rotational",
    means: "a sun: its rays bloom outward like a solar corona as they wheel calmly around the disc",
    says: "All eight rays radiate outward in a pure-flat corona bloom with a subtle cardinal-to-diagonal cadence, pause at the radiant apex, and turn 45 degrees onto exact 8-fold rest.",
    whyRung: "Pure-flat radial endpoint bloom (zero stroke scaling) plus 45° symmetric rotation with apex breath (L-59, L-61).",
    holds: false,
    duration: 940,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const disc = c.children[0];
      const rayEls = [...c.children].slice(1);
      if (!disc || rayEls.length !== 8) return;

      // Exact unit directions matching svg/sun.svg child order (1..8)
      const S = Math.SQRT1_2;
      const raySpecs = [
        { ux: 0, uy: -1, diag: false },  // 1: M12 2v2
        { ux: 0, uy: 1, diag: false },   // 2: M12 20v2
        { ux: -S, uy: -S, diag: true },  // 3: m4.93 4.93 1.41 1.41
        { ux: S, uy: S, diag: true },    // 4: m17.66 17.66 1.41 1.41
        { ux: -1, uy: 0, diag: false },  // 5: M2 12h2
        { ux: 1, uy: 0, diag: false },   // 6: M20 12h2
        { ux: -S, uy: S, diag: true },   // 7: m6.34 17.66-1.41 1.41
        { ux: S, uy: -S, diag: true },   // 8: m19.07 4.93-1.41 1.41
      ];

      const raysGroup = wrapPart(rayEls, [12, 12]);
      ctx.track(raysGroup, { rotate: calmTurn(45, 900, 0) }, 940);

      const cardinalBloom = breathe(1, {
        at: 0,
        out: 250,
        hold: 210,
        back: 400,
        outEase: "out",
        backEase: "inOut",
      });
      const diagonalBloom = breathe(1, {
        at: 40,
        out: 240,
        hold: 200,
        back: 380,
        outEase: "out",
        backEase: "inOut",
      });
      const discBreath = breathe(0.55, {
        at: 20,
        out: 250,
        hold: 200,
        back: 390,
        outEase: "out",
        backEase: "inOut",
      });

      ctx.morph({
        duration: 900,
        onUpdate(u, ms) {
          const bCard = u >= 0.96 ? 0 : cardinalBloom(ms);
          const bDiag = u >= 0.96 ? 0 : diagonalBloom(ms);
          const rDisc = 4 + (u >= 0.96 ? 0 : discBreath(ms));
          disc.setAttribute("r", rDisc.toFixed(2));

          for (let i = 0; i < rayEls.length; i++) {
            const { ux, uy, diag } = raySpecs[i];
            const b = diag ? bDiag : bCard;
            const rIn = lerp(8.0, 7.45, b);
            const rOut = lerp(10.0, 10.85, b);
            const x1 = (12 + ux * rIn).toFixed(2);
            const y1 = (12 + uy * rIn).toFixed(2);
            const x2 = (12 + ux * rOut).toFixed(2);
            const y2 = (12 + uy * rOut).toFixed(2);
            rayEls[i].setAttribute("d", `M${x1} ${y1}L${x2} ${y2}`);
          }
        },
      });
    },
  },
}
