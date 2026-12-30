export default {
  // 164. shared-space (vb 174 162 910 910: embracing brackets open cleanly around center dot [629, 624] and hold)
  "shared-space": {
    rung: 1,
    motionClass: "containers",
    means: "a shared space mark: brackets open wide around the center",
    says: "The center dot anchors while left and right brackets glide outward and tilt open symmetrically, staying open while hovered.",
    whyRung: "Opening both brackets around the true center dot directly expresses a welcoming shared container (L-39, L-59).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const [rightBracket, leftBracket] = explodePath(svg.querySelector("path"));
      const rPart = wrapPart(rightBracket, [629, 624]);
      const lPart = wrapPart(leftBracket, [629, 624]);
      ctx.track(
        lPart,
        {
          x: go(-40, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
          rotate: go(-1.5, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
        },
        360
      );
      ctx.track(
        rPart,
        {
          x: go(40, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
          rotate: go(1.5, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
        },
        360
      );
    },
  },
}
