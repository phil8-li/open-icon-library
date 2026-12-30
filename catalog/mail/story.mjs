export default {
  // 81. mail (envelope V-flap hinges cleanly open upward as top rim hands off to open lip — holds on hover)
  mail: {
    rung: 1,
    motionClass: "containers",
    means: "an envelope: its flap hinges open upward",
    says: "The envelope body holds while the V-flap flips upward around its hinge line and the rounded top edge flattens into the lip of the open mouth, which stays open while hovered.",
    whyRung: "Opening the envelope flap uses its own path cleanly on its real hinge (L-39, L-59).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const flap = c.children[0];
      const rect = c.children[1];
      if (!flap || !rect) return;
      rect.style.opacity = "0";

      addExtra(c, "path", {
        d: "M2 7V17a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V7",
        fill: "none",
        stroke: "currentColor",
      });
      const topCap = addExtra(c, "path", {
        d: "M2 7a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3",
        fill: "none",
        stroke: "currentColor",
      });
      c.appendChild(flap);

      const easeOpen = keys([[0, 0], [270, 1]], "inOut");
      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = Math.max(0, easeOpen(ms));
          // Flap = the glyph's own V (2.5,7.5)→(10.8,13)→curve→(13.2,13)→(21.5,7.5), flipped up about
          // its hinge line; its little curve flips with it. Rest geometry is exact at k = 0.
          const vy = lerp(13, 1.6, k);
          const bend = 0.7 * (1 - 2 * k);
          flap.setAttribute(
            "d",
            `M2.5 7.5 L10.8 ${vy.toFixed(2)} c1 ${bend.toFixed(2)} 1.4 ${bend.toFixed(2)} 2.4 0 L21.5 7.5`
          );
          // The rounded top edge sinks to the hinge line and flattens into the open mouth's lip: one stroke, no swap.
          const r = 3 * (1 - Math.min(1, k));
          topCap.setAttribute("d", r > 0.01 ? `M2 7a${f2(r)} ${f2(r)} 0 0 1 ${f2(r)} ${f2(-r)}H${f2(22 - r)}a${f2(r)} ${f2(r)} 0 0 1 ${f2(r)} ${f2(r)}` : "M2 7H22");
        },
      });
    },
  },
}
