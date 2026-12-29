export default {
  // 81. mail (envelope V-flap hinges cleanly open upward as top rim hands off to open lip — holds on hover)
  mail: {
    rung: 1,
    motionClass: "containers",
    means: "an envelope: its flap hinges open upward",
    says: "The envelope body holds while the V-flap flips upward around its hinge line, revealing the open mouth while hovered.",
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
      const pocketLip = addExtra(c, "path", {
        d: "M2 7H22",
        fill: "none",
        stroke: "currentColor",
        opacity: "0",
      });
      c.appendChild(flap);

      const easeOpen = settle(1, { from: 0, spring: SPRINGS.firm, within: 360 });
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
          // Opaque swap (no grey cross-fade): the rounded top edge becomes the open mouth's lip.
          const open = k > 0.56;
          topCap.style.opacity = open ? "0" : "1";
          pocketLip.style.opacity = open ? "1" : "0";
        },
      });
    },
  },
}
