export default {
  // 88. minus-circle (outer ring holds whole; inner minus dash sweeps left to right)
  "minus-circle": {
    rung: 3,
    motionClass: "drawing",
    means: "a remove circle: a minus stroke drawn inside a ring",
    says: "The minus presses down as half of it is taken away, the ring gives way 35 ms later, and both come up as the stroke draws out again.",
    whyRung: "Removing is taking away: half of the minus goes and returns, left end pinned, as in minus. The ring takes the press as one rigid part, so the act reads at 16 px.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const ringEl = c.querySelector("circle");
      const barEl = c.querySelector("path");
      if (!ringEl || !barEl) return;
      const box = barEl.getBBox();
      const leftAtStart = startsNear(barEl, [box.x, box.y]);
      const b = timeline([[0, 1], [150, 0.5], [200, 0.5], [430, 1]]);
      strokeSpan(barEl, ctx, (ms) => (leftAtStart ? [0, b(ms)] : [1 - b(ms), 1]), { duration: 640 });
      const ring = wrapPart(ringEl, [12, 12]);
      const bar = wrapPart(barEl, [12, 12]);
      ctx.track(bar, { y: timeline([[0, 0], [140, 1], [200, 1], [400, 0]]) }, 640);
      ctx.track(ring, { y: timeline([[0, 0], [35, 0], [175, 0.5], [220, 0.5], [470, 0]]) }, 640);
    },
  },
}
