export default {
  // 46. eye (pure-flat anatomical curved eyelid blink with live SVG <mask> pupil occlusion)
  eye: {
    rung: 1,
    motionClass: "gestures",
    means: "an eye: its upper eyelid blinks naturally over the pupil",
    says: "The upper lid sweeps down over the masked pupil to meet the lower lid on a gently curved closed arc, holds briefly, and reopens smoothly at constant stroke weight.",
    whyRung: "Real eyelid morphing plus a flat <mask> aperture occludes the pupil cleanly with constant 2px ink (L-33, L-59, L-61).",
    holds: false,
    duration: 560,
    animate(svg, ctx) {
      const outline = svg.querySelector("path");
      const pupil = svg.querySelector("circle");
      if (!outline || !pupil) return;

      const { id: maskId, mask } = addMask(svg, { baseFill: "black" });
      const maskAperture = addExtra(mask, "path", {
        d: outline.getAttribute("d"),
        fill: "white",
        stroke: "none",
      });
      pupil.setAttribute("mask", `url(#${maskId})`);

      ctx.morph({
        duration: 560,
        onUpdate(_u, ms) {
          // Natural human blink: crisp 120ms close, brief 65ms closed beat (not a "hide" hold), smooth 290ms reopen
          let close = 0;
          if (ms < 120) close = EASES.inOut(ms / 120);
          else if (ms < 185) close = 1;
          else if (ms < 475) close = 1 - EASES.out((ms - 185) / 290);

          // Upper lid sweeps down 2:1 vs lower lid to meet on a natural curved closed-eyelid arc (y=14.4 apex)
          const uy1 = lerp(7.0, 13.4, close);
          const uy2 = lerp(4.5, 14.4, close);
          const ly1 = lerp(17.0, 13.4, close);
          const ly2 = lerp(19.5, 14.4, close);

          const d =
            `M2 12 C4 ${uy1.toFixed(2)} 7.3 ${uy2.toFixed(2)} 12 ${uy2.toFixed(2)} ` +
            `C16.7 ${uy2.toFixed(2)} 20 ${uy1.toFixed(2)} 22 12 ` +
            `C20 ${ly1.toFixed(2)} 16.7 ${ly2.toFixed(2)} 12 ${ly2.toFixed(2)} ` +
            `C7.3 ${ly2.toFixed(2)} 4 ${ly1.toFixed(2)} 2 12 Z`;

          outline.setAttribute("d", d);
          maskAperture.setAttribute("d", d);
          // Fade mask fill out in final 6% of closure so zero antialias hairline peeks behind the 2px closed lid
          const maskOp = close > 0.92 ? Math.max(0, 1 - (close - 0.92) / 0.06) : 1;
          maskAperture.setAttribute("fill-opacity", maskOp.toFixed(3));
          pupil.setAttribute("cy", (12 + 0.45 * close).toFixed(2));
        },
      });
    },
  },
}
