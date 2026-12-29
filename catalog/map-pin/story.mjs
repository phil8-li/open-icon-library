export default {
  // 83. map-pin (plants firmly downward onto location; inner aperture settles with landing inertia)
  "map-pin": {
    rung: 1,
    motionClass: "directional",
    means: "a map pin: it plants onto a location",
    says: "The pin lifts off the map, drops onto the spot with a small landing overshoot, and settles exactly in place.",
    whyRung: "A pin drop is the gesture of marking a place: lift (preparation, orthogonal to nothing), fall, land, settle — the whole pin moves as one object.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      const pin = kids.find((el) => el.tagName.toLowerCase() === "path");
      const dot = kids.find((el) => el.tagName.toLowerCase() === "circle");
      if (!pin) return;
      const pb = pin.getBBox();
      const body = wrapPart(dot ? [pin, dot] : [pin], [12, pb.y + pb.height]);
      // Pin drop: it lifts 0.9u off the map (the crown cap stays inside the viewBox), drops onto the spot
      // with a small landing overshoot (+0.9u keeps the tip cap inside) and settles exactly in place.
      const drop = keys([[0, 0], [130, -0.9], [240, 0.9], [320, -0.2], [410, 0], [720, 0]], "inOut");
      ctx.track(body, { y: drop }, 720);
    },
  },
}
