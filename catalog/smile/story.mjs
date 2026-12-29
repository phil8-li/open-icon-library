export default {
  // 128. smile (pure-flat geometric wink morph + living asymmetric grin with calm Ma beat)
  smile: {
    rung: 1,
    motionClass: "gestures",
    means: "a smiling face: it gives a warm wink and grin",
    says: "The face frame and left eye hold steady while the right eye folds into a curved happy wink arc and the smile deepens asymmetrically before opening back to rest.",
    whyRung: "Morphing the wink arc and living smile curve in flat 2px ink avoids abrupt opacity swaps and keeps strokes constant (L-33, L-59, L-61).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const circles = [...svg.querySelectorAll("circle")];
      const rightEye = circles[2]; // cx=15.5, cy=9, r=1.2
      const mouth = svg.querySelector("path");
      if (!rightEye || !mouth) return;

      const winkArc = addExtra(svg, "path", {
        d: "M15.5 9 Q15.5 9 15.5 9",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        opacity: "0",
      });

      const winkTrack = breathe(1, { at: 0, out: 150, hold: 250, back: 240, outEase: "out", backEase: "inOut" });
      const grinTrack = breathe(1, { at: 35, out: 170, hold: 240, back: 255, outEase: "out", backEase: "inOut" });

      ctx.morph({
        duration: 760,
        onUpdate(_u, ms) {
          const w = winkTrack(ms);
          if (w < 0.04) {
            rightEye.style.opacity = "1";
            winkArc.style.opacity = "0";
          } else {
            const halfW = 1.7 * w;
            const endY = 9 + 0.45 * w;
            const ctrlY = 9 - 1.45 * w;
            winkArc.setAttribute(
              "d",
              `M${(15.5 - halfW).toFixed(2)} ${endY.toFixed(2)} Q15.5 ${ctrlY.toFixed(2)} ${(15.5 + halfW).toFixed(2)} ${endY.toFixed(2)}`
            );
            rightEye.style.opacity = w < 0.22 ? (1 - (w - 0.04) / 0.18).toFixed(2) : "0";
            winkArc.style.opacity = w < 0.18 ? ((w - 0.04) / 0.14).toFixed(2) : "1";
          }

          const s = grinTrack(ms);
          const lx = 8 - 0.35 * s;
          const ly = 14 - 0.25 * s;
          const rx = 16 + 0.65 * s;
          const ry = 14 - 0.65 * s;
          const by = 16 + 0.85 * s;
          mouth.setAttribute(
            "d",
            `M${lx.toFixed(2)} ${ly.toFixed(2)} C${lx.toFixed(2)} ${ly.toFixed(2)} ${(9.5 - 0.15 * s).toFixed(2)} ${by.toFixed(2)} 12 ${by.toFixed(2)} ` +
              `C${(14.5 + 0.3 * s).toFixed(2)} ${by.toFixed(2)} ${rx.toFixed(2)} ${ry.toFixed(2)} ${rx.toFixed(2)} ${ry.toFixed(2)}`
          );
        },
      });
    },
  },
}
