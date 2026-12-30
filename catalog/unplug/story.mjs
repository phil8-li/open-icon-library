export default {
  // 147. unplug (plug and socket pop apart along the 45° diagonal with crisp pure-flat spark-gap ticks; holds while hovered)
  unplug: {
    rung: 2,
    motionClass: "mechanical",
    means: "an unplugged connector: plug and socket separate across a live spark gap",
    says: "Plug and socket pull crisply apart along the 45-degree diagonal as two flat spark ticks snap open in the air gap and hold while hovered.",
    whyRung: "Separating both halves and flashing pure-flat disconnect ticks from the exact seam makes unplugging unmistakable (L-09, L-14, L-47, L-59).",
    holds: true,
    duration: 360,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      // Snapshot live HTMLCollection BEFORE wrapPart mutates DOM order (fixes P1.3 dropped socket body!)
      const kids = [...c.children];
      // Lower-left plug: [1] cord, [2] body, [3,4] prongs
      const plug = wrapPart([kids[1], kids[2], kids[3], kids[4]], [8, 16]);
      // Upper-right socket: [0] cord, [5] body
      const socket = wrapPart([kids[0], kids[5]], [16, 8]);

      ctx.track(
        plug,
        {
          x: go(-1.0, { dur: 280, ease: "spring", spring: MOTION.detent }),
          y: go(1.0, { dur: 280, ease: "spring", spring: MOTION.detent }),
        },
        360
      );
      ctx.track(
        socket,
        {
          x: go(1.0, { dur: 280, ease: "spring", spring: MOTION.detent }),
          y: go(-1.0, { dur: 280, ease: "spring", spring: MOTION.detent }),
        },
        360
      );

      // Pure flat ink spark-gap ticks straddling the exact disconnect midpoint (13.25, 10.75)
      const sparkNW = addExtra(c, "path", {
        d: "M11.6 9.1L11.6 9.1",
        fill: "none",
        stroke: "currentColor",
        "stroke-linecap": "round",
        opacity: "0",
      });
      const sparkSE = addExtra(c, "path", {
        d: "M14.9 12.4L14.9 12.4",
        fill: "none",
        stroke: "currentColor",
        "stroke-linecap": "round",
        opacity: "0",
      });

      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = EASES.out(clamp01((ms - 75) / 185));
          if (k <= 0.01) {
            sparkNW.style.opacity = "0";
            sparkSE.style.opacity = "0";
            sparkNW.setAttribute("d", "M11.6 9.1L11.6 9.1");
            sparkSE.setAttribute("d", "M14.9 12.4L14.9 12.4");
          } else {
            sparkNW.style.opacity = "1";
            sparkSE.style.opacity = "1";
            sparkNW.setAttribute("d", `M11.6 9.1L${lerp(11.6, 9.7, k).toFixed(2)} ${lerp(9.1, 7.2, k).toFixed(2)}`);
            sparkSE.setAttribute("d", `M14.9 12.4L${lerp(14.9, 16.8, k).toFixed(2)} ${lerp(12.4, 14.3, k).toFixed(2)}`);
          }
        },
      });
    },
  },
}
