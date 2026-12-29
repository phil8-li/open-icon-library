export default {
  // 151. wand-2 (wand flicks from handle; 3 sparkles push outward and turn 90° onto rest in cascade — L-52)
  "wand-2": {
    rung: 1,
    motionClass: "tools",
    means: "a magic wand: it flicks and casts three sparkles",
    says: "The wand flicks from its handle while the three sparkles push outward and twinkle a crisp quarter turn in cascade.",
    whyRung: "Wand drives first; each exploded sparkle answers on its own staggered spring and outward breath (L-52), in full ink throughout.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      // Snapshot the exploded subpaths before wrapping: [0] wand body, [1] separator band,
      // [2,3] sparkle (5,4.5), [4,5] sparkle (20,4), [6,7] sparkle (20,19).
      const parts = explodePath(path);
      if (parts.length < 8) return;
      const centerOf = (a, b) => {
        const A = a.getBBox();
        const B = b.getBBox();
        const x0 = Math.min(A.x, B.x), y0 = Math.min(A.y, B.y);
        const x1 = Math.max(A.x + A.width, B.x + B.width), y1 = Math.max(A.y + A.height, B.y + B.height);
        return [(x0 + x1) / 2, (y0 + y1) / 2];
      };
      const wand = wrapPart([parts[0], parts[1]], [4.5, 20.5]);
      const sparks = [
        [parts[2], parts[3]],
        [parts[4], parts[5]],
        [parts[6], parts[7]],
      ].map((pair) => wrapPart(pair, centerOf(...pair)));

      // Driver: crisp cast flick from the handle, brief apex breath, small forward follow-through
      ctx.track(
        wand,
        {
          rotate: keys(
            [
              [0, 0],
              [165, -14],
              [235, -13],
              [400, 4],
              [560, -1],
              [700, 0],
            ],
            "out"
          ),
        },
        780
      );

      // Driven: each sparkle pushes a little outward and turns 90° onto its exact 4-fold rest,
      // fully landed (within) before the clock ends so the last frame is the static glyph.
      const bursts = [
        { dx: -0.7, dy: -0.65, at: 95 },
        { dx: 0.55, dy: -0.65, at: 185 },
        { dx: 0.6, dy: 0.65, at: 275 },
      ];
      bursts.forEach(({ dx, dy, at }, i) => {
        ctx.track(
          sparks[i],
          {
            x: breathe(dx, { at, out: 140, hold: 100, back: 220 }),
            y: breathe(dy, { at, out: 140, hold: 100, back: 220 }),
            rotate: settle(90, { from: 0, at, spring: SPRINGS.brisk, within: 780 - 40 - at }),
          },
          780
        );
      });
    },
  },
}
