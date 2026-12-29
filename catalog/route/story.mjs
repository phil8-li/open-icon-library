export default {
  // 116. route (folded map plane holds steady; pin above plants downward onto the map)
  route: {
    rung: 1,
    motionClass: "directional",
    means: "a route pin: the destination plants onto the map",
    says: "The folded map holds steady while the pin plants downward onto it, settles its pinpoint calmly, and springs back.",
    whyRung: "Held map base with coupled pin-and-aperture plant matching its map-pin sibling (L-43, L-47, L-52, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const pinBody = wrapPart(c.children[0], [12, 17]);
      const dot = c.children[1];
      // Tip at y=17, map floor at y=22 -> +2.3 lands cleanly at y=19.3 inside the map
      const { body, circle } = pinPlantTracks(2.3, 0.28);

      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          pinBody.style.transform = `translate(0px, ${f2(body(ms))}px)`;
          dot.setAttribute("cy", f2(8 + circle(ms)));
        },
      });
    },
  },
}
