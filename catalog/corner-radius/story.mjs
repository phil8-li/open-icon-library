export default {
  // 40. corner-radius (live radius morph sweeping round -> tight -> rest with calm Ma beats)
  "corner-radius": {
    rung: 1,
    motionClass: "tools",
    means: "a corner radius handle: dragging it rounds and sharpens the corner",
    says: "The handle glides diagonally as the corner sweeps into a deep curve, holds, tightens sharply, and returns.",
    whyRung: "Directly morphing the arc geometry and tracking center dot shows the exact mechanism of a radius control.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const arc = svg.querySelector("path");
      const dot = svg.querySelector("circle");
      if (!arc || !dot) return;
      ctx.morph({
        duration: 820,
        onUpdate(u) {
          let r = 6.5;
          if (u < 0.28) r = lerp(6.5, 11.4, EASES.out(u / 0.28));
          else if (u < 0.44) r = 11.4; // Calm Ma hold at deep rounded curve (L-61)
          else if (u < 0.66) r = lerp(11.4, 3.1, EASES.inOut((u - 0.44) / 0.22));
          else if (u < 0.78) r = 3.1; // Crisp hold at tight sharp corner with clean dot clearance
          else if (u < 0.96) r = lerp(3.1, 6.5, EASES.out((u - 0.78) / 0.18));
          const c = 3.5 + r;
          arc.setAttribute(
            "d",
            `M3.5 21V${c.toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${r.toFixed(2)}-${r.toFixed(2)}H21`
          );
          dot.setAttribute("cx", c.toFixed(2));
          dot.setAttribute("cy", c.toFixed(2));
        },
      });
    },
  },
}
