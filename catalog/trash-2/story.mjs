export default {
  // 143. trash-2 (lid hinges open -24° on exact left bin rim [5, 6], holds while hovered)
  "trash-2": {
    rung: 1,
    motionClass: "containers",
    means: "a trash bin: its lid hinges open",
    says: "The bin dips as if its pedal were pressed and the lid swings open 11 degrees on its left hinge 40 ms later, staying open while hovered.",
    whyRung: "Pivoting directly on the left rim keeps the lid physically hinged to the body (L-39).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const lidParts = [...svg.querySelectorAll('[data-trash-part="lid"]')];
      const all = [...svg.querySelectorAll("[data-trash-part]")];
      if (!lidParts.length) return;
      // Hinge = left end of the lid line, read from the glyph.
      const lb = lidParts[0].getBBox();
      const hx = lb.x + 2;
      const hy = lb.y + lb.height / 2;
      // Two beats: the bin dips 1u (a pedal press) and the lid swings open on its left hinge 40 ms later.
      // The dip buys the handle the room it needs: at -11° its cap stays inside the viewBox.
      const can = wrapPart(all, [12, 12]);
      const lid = wrapPart(lidParts, [hx, hy]);
      ctx.track(can, { y: go(1, { dur: 200, ease: "spring", spring: MOTION.detent }) }, 340);
      ctx.track(lid, { rotate: hinge(-11, { at: 40, dur: 290, spring: MOTION.lid }) }, 340);
      // The body's right wall top drops 0.9u along the wall as the lid swings, so the open lip keeps
      // ~1.5u of white at 16 px (like archive).
      const bodyEl = svg.querySelector('[data-trash-part="body"]');
      const bodyD = bodyEl ? bodyEl.getAttribute("d") || "" : "";
      const end = bodyD.match(/L\s*([\d.]+)[\s,]+([\d.]+)\s*$/);
      if (end) {
        const [ex, ey] = [Number(end[1]), Number(end[2])];
        const open = hinge(1, { at: 40, dur: 290, spring: MOTION.lid });
        ctx.morph({
          duration: 340,
          onUpdate(_u, ms) {
            const k = Math.max(0, open(ms));
            bodyEl.setAttribute("d", k > 0 ? bodyD.replace(/L\s*[\d.]+[\s,]+[\d.]+\s*$/, `L${(ex - 0.08 * k).toFixed(2)} ${(ey + 0.9 * k).toFixed(2)}`) : bodyD);
          },
        });
      }
    },
  },
}
