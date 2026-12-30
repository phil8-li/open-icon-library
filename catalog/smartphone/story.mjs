export default {
  // 127. smartphone — incoming notification pill drops into the screen with a crisp haptic buzz and side vibration ticks (L-52, L-61)
  smartphone: {
    rung: 2,
    motionClass: "signals",
    means: "a smartphone: it buzzes with an incoming notification",
    says: "The phone starts to buzz sideways with a full-weight tick at each side while a notification slides down from the speaker, widens, waits, and slides back.",
    whyRung: "A buzz is real physics for a phone, and the message explains it. The notification starts as the speaker line itself, so nothing fades in, and the ticks grow by length.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const body = wrapWhole(svg, [12, 12]);
      ctx.track(body, { x: timeline([[0, 0], [70, -0.45], [150, 0.5], [230, -0.4], [310, 0.25], [390, -0.1], [450, 0]]) }, 760);

      const ink = { d: "", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round" };
      // Speaker line at y 6 on the 24 px master. The 16 px master has none: the note then opens from a point.
      const speaker = [...body.querySelectorAll("path")].some((el) => el.getBBox().y < 9);
      const note = addExtra(svg, "path", ink);
      const drop = timeline([[0, 0], [60, 0], [240, 1], [430, 1], [640, 0]]);
      // Side ticks: ink 0.5..2.5, 1u or more from the case at the widest swing.
      const ticks = [1.5, 22.5].map((x) => ({ x, el: addExtra(svg, "path", ink) }));
      const tick = timeline([[0, 0], [30, 0], [170, 2.5], [330, 2.5], [450, 0]]);
      ctx.morph({
        duration: 760,
        onUpdate(_u, ms) {
          const k = drop(ms);
          const h = speaker ? lerp(2, 3, k) : 3 * k;
          note.setAttribute("d", k > 1e-3 ? `M${(12 - h).toFixed(3)} ${lerp(speaker ? 6 : 8, 10.5, k).toFixed(3)}H${(12 + h).toFixed(3)}` : "");
          const t = tick(ms);
          for (const { x, el } of ticks) el.setAttribute("d", t > 0.01 ? `M${x} ${(12 - t).toFixed(3)}V${(12 + t).toFixed(3)}` : "");
        },
      });
    },
  },
}
