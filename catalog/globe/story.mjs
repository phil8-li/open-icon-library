export default {
  // 61. globe (3 spherically-projected flat meridians rotate continuously eastward inside clipped sphere)
  globe: {
    rung: 1,
    motionClass: "rotational",
    means: "a globe: Earth turns continuously eastward around its axis",
    says: "The outer sphere and equator hold while longitude meridians emerge from the west limb, sweep eastward, and recede onto the east limb.",
    whyRung: "Three spherically projected longitude curves rotate seamlessly across a clipped sphere without pinching.",
    holds: false,
    duration: 920,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const [, origMeridian] = explodePath(path);
      if (!origMeridian) return;
      origMeridian.style.opacity = "0";

      const clipId = addClipPath(svg, "M2.4 12a9.6 9.6 0 1 0 19.2 0a9.6 9.6 0 1 0-19.2 0Z");
      const mGroup = addExtra(svg, "g", { "clip-path": `url(#${clipId})` });
      const mkMeridian = () =>
        addExtra(mGroup, "path", { fill: "none", stroke: "currentColor" });
      const mWest = mkMeridian();
      const mMid = mkMeridian();
      const mEast = mkMeridian();

      // Exact spherical projection: c_max = (4/3) * R = 12.667 gives resting c = ±5 at phi = ±23.25°
      const C_MAX = 12.667;
      const PHI0 = Math.asin(5 / C_MAX);
      const HALF_PI = Math.PI / 2;
      const arcD = (c) =>
        `M12 2.5C${(12 + c).toFixed(2)} 7.5 ${(12 + c).toFixed(2)} 16.5 12 21.5`;

      const update = (u) => {
        const p = EASES.inOut(u);
        const cWest = C_MAX * Math.sin(lerp(-HALF_PI, -PHI0, p));
        const cMid = C_MAX * Math.sin(lerp(-PHI0, PHI0, p));
        const cEast = C_MAX * Math.sin(lerp(PHI0, HALF_PI, p));

        mWest.setAttribute("d", arcD(cWest));
        mMid.setAttribute("d", arcD(cMid));
        mEast.setAttribute("d", arcD(cEast));

        // Smooth limb fade right at the outer circle horizon so zero pixel pop occurs
        mWest.style.opacity = p < 0.12 ? String((p / 0.12).toFixed(2)) : "1";
        mMid.style.opacity = "1";
        mEast.style.opacity = p > 0.88 ? String(((1 - p) / 0.12).toFixed(2)) : "1";
      };

      update(0);
      ctx.morph({ duration: 900, onUpdate: update });
    },
  },
}
