export default {
  // 129. smile-plus (top-right '+' grows arm by arm; smile deepens & eyes lift warmly)
  "smile-plus": {
    rung: 1,
    motionClass: "rotational",
    means: "an add-reaction face: its plus turns and the face brightens into a bigger smile",
    says: "The outer ring holds while the top-right plus reaches outward and the smile and eyes lift warmly in answer.",
    whyRung: "Coupled 2-body reaction (L-52): the plus triggers the reaction and the face responds joyfully at constant stroke weight.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      // parts: 0=outer face ring, 1=smile (M8 14s1.5 2 4 2 4-2 4-2), 2=plus H (M16 5h6), 3=plus V (M19 2v6)
      const smile = parts[1];
      const hBar = parts[2];
      const vBar = parts[3];
      const eyes = [...svg.querySelectorAll("circle")];
      if (!smile || !hBar || !vBar) return;

      animatePlusArms(ctx, { hBar, vBar, cx: 19, cy: 5, baseHalf: 3, peakDelta: 0.45, duration: 680 });

      const joy = breathe(1, {
        at: 60,
        out: 190,
        hold: 160,
        back: 280,
        outEase: "out",
        backEase: "inOut",
      });
      ctx.morph({
        duration: 700,
        onUpdate(u, ms) {
          const k = u >= 0.98 ? 0 : joy(ms);
          const sx = lerp(8, 7.6, k);
          const sy = lerp(14, 13.7, k);
          const c1x = lerp(1.5, 1.7, k);
          const c1y = lerp(2.0, 3.0, k);
          const dx = lerp(4.0, 4.4, k);
          smile.setAttribute(
            "d",
            `M${sx.toFixed(2)} ${sy.toFixed(2)}s${c1x.toFixed(2)} ${c1y.toFixed(2)} ${dx.toFixed(2)} ${c1y.toFixed(2)} ${dx.toFixed(2)} ${(-c1y).toFixed(2)} ${dx.toFixed(2)} ${(-c1y).toFixed(2)}`
          );
          const eyeY = lerp(9, 8.4, k).toFixed(2);
          for (const eye of eyes) eye.setAttribute("cy", eyeY);
        },
      });
    },
  },
}
