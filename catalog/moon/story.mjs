export default {
  // 89. moon (CROWN JEWEL — pure-flat partial eclipse shadow glide + quiet flat star glint)
  moon: {
    rung: 2,
    motionClass: "rotational",
    means: "a crescent moon: an eclipse shadow glides softly across its lunar arc",
    says: "A pure-flat occluding circle glides smoothly across the crescent to cast a clean partial eclipse, pauses with a quiet flat star glint, and clears back to rest.",
    whyRung: "Pure-flat mask occlusion (L-59, L-61) uses the moon's own circular geometry to tell an unmistakable lunar eclipse story.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const moonPath = c.children[0];
      if (!moonPath) return;
      const moonD = moonPath.getAttribute("d") || "";

      // Pure-flat SVG mask in moonPath's local 0..24 coordinate space (inherited from c)
      const { id: maskId, mask } = addMask(svg, {
        x: -4,
        y: -4,
        width: 32,
        height: 32,
        baseFill: "white",
      });
      const occluder = addExtra(mask, "circle", {
        cx: "9.5",
        cy: "14.5",
        r: "12.2",
        fill: "black",
        stroke: "black", // without it the mask inherits currentColor: a grey rim on light, a larger umbra on dark
      });

      // Flat currentColor lunar umbra tucked beneath the full-weight crescent outline
      const shadowPath = addExtra(c, "path", {
        d: moonD,
        fill: "currentColor",
        stroke: "none",
        mask: `url(#${maskId})`,
      });
      c.insertBefore(shadowPath, moonPath);

      // Gentle celestial tilt carries both shadow and crescent outline together
      const moonGroup = wrapPart([shadowPath, moonPath], [12, 12]);
      ctx.track(
        moonGroup,
        {
          rotate: breathe(-7, {
            at: 0,
            out: 250,
            hold: 190,
            back: 330,
            outEase: "out",
            backEase: "inOut",
          }),
        },
        820
      );

      // Quiet pure-flat 4-point star glint in the crescent's upper-right sky niche (17.6, 6.4)
      const starH = addExtra(c, "path", {
        d: "M17.6 6.4H17.6",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        opacity: "0",
      });
      const starV = addExtra(c, "path", {
        d: "M17.6 6.4V6.4",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        opacity: "0",
      });

      const eclipseCurve = breathe(1, {
        at: 0,
        out: 250,
        hold: 190,
        back: 330,
        outEase: "out",
        backEase: "inOut",
      });
      const starCurve = breathe(1, {
        at: 130,
        out: 180,
        hold: 190,
        back: 230,
        outEase: "out",
        backEase: "inOut",
      });

      ctx.morph({
        duration: 800,
        onUpdate(u, ms) {
          const e = u >= 0.98 ? 0 : eclipseCurve(ms);
          // Glide occluder along 7:30 -> 1:30 axis from full cover (9.5, 14.5, r=12.2) to partial eclipse (16.4, 7.6, r=11.2)
          occluder.setAttribute("cx", lerp(9.5, 16.4, e).toFixed(2));
          occluder.setAttribute("cy", lerp(14.5, 7.6, e).toFixed(2));
          occluder.setAttribute("r", lerp(12.2, 11.2, e).toFixed(2));

          const s = u >= 0.96 ? 0 : starCurve(ms);
          const arm = 2 * s;
          if (arm < 0.08) {
            starH.setAttribute("opacity", "0");
            starV.setAttribute("opacity", "0");
          } else {
            starH.setAttribute("opacity", "1");
            starV.setAttribute("opacity", "1");
            starH.setAttribute("d", `M${(17.6 - arm).toFixed(2)} 6.4H${(17.6 + arm).toFixed(2)}`);
            starV.setAttribute("d", `M17.6 ${(6.4 - arm).toFixed(2)}V${(6.4 + arm).toFixed(2)}`);
          }
        },
      });
    },
  },
}
