export default {
  // 79. lock (shackle pops up & pivots clockwise +18° around right socket, right leg masked inside body!)
  lock: {
    rung: 1,
    motionClass: "containers",
    means: "a padlock: its shackle pops open on its right hinge",
    says: "The lock body holds while the shackle pops up and swings open clockwise on its seated right leg, staying unlocked while hovered.",
    whyRung: "Masking an extended right leg inside the body keeps the hinge seated as the left leg pops cleanly free (L-39, L-59).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const shacklePath = svg.querySelector("path");
      if (!shacklePath) return;

      // Extend the right leg 3u down into the body (from the glyph's own shackle) and hide the
      // submerged part with a mask cut along the body's top edge.
      const body = svg.querySelector("rect");
      const bb = body ? body.getBBox() : { x: 4, y: 10, width: 16, height: 11 };
      const L = shacklePath.getTotalLength();
      const foot = shacklePath.getPointAtLength(L);
      shacklePath.setAttribute("d", `${shacklePath.getAttribute("d")}v3`);
      const { id: maskId, mask } = addMask(svg, { x: -4, y: -8, width: 32, height: 32 });
      addExtra(mask, "rect", { x: bb.x - 1, y: bb.y + 0.4, width: bb.width + 2, height: bb.height + 1.6, fill: "black" });

      const maskHost = document.createElementNS(SVG_NS, "g");
      maskHost.dataset.fxPart = "true";
      maskHost.setAttribute("mask", `url(#${maskId})`);
      shacklePath.parentNode.insertBefore(maskHost, shacklePath);
      maskHost.appendChild(shacklePath);

      const shackle = wrapPart(shacklePath, [foot.x, foot.y]);
      // Authentic padlock mechanics: axial vertical unlock release leads first (0ms),
      // then the shackle swings open clockwise 10° on its right socket 65ms later (painted ink stays inside 0..24, P1.5)
      ctx.track(
        shackle,
        {
          // -0.3u lift then a 16° swing: the free leg clears the body while the crown cap stays inside
          // the viewBox (crown ink starts at y1.5; -0.6u put it 0.22u outside)
          y: go(-0.3, { at: 0, dur: 220, ease: "spring", spring: MOTION.detent }),
          rotate: go(16, { at: 65, dur: 315, ease: "spring", spring: MOTION.lid }),
        },
        380
      );
    },
  },
}
