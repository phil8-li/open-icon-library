export default {
  // 135. square-plus (frame holds; inner '+' grows arm by arm)
  "square-plus": {
    rung: 1,
    motionClass: "rotational",
    means: "a framed add button: the inner plus grows inside its square",
    says: "The plus reaches sideways and the side walls make room, then it reaches up and down and the top and bottom follow, before everything settles.",
    whyRung: "The plus needs space, so the frame gives it: walls answer arms 35 ms later, one axis after the other. Only edges move; the stroke stays 2u.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const box = svg.querySelector("rect");
      const bars = [...svg.querySelectorAll("path")];
      if (!box || bars.length < 2) return;
      // bars[0]: M8 12h8 (horizontal), bars[1]: M12 8v8 (vertical)
      animatePlusArms(ctx, { hBar: bars[0], vBar: bars[1], cx: 12, cy: 12, baseHalf: 4, peakDelta: 1.6, duration: 680 });
      const names = ["x", "y", "width", "height"];
      const rest = names.map((n) => box.getAttribute(n));
      const [x, y, w, h] = rest.map(Number);
      const push = (at) => keys([[0, 0], [at, 0], [at + 150, 0.4], [at + 220, 0.4], [at + 430, 0]], "inOut");
      const [px, py] = [push(35), push(80)];
      ctx.morph({
        duration: 680,
        onUpdate(_u, ms) {
          const [a, b] = [px(ms), py(ms)];
          const now = a < 1e-3 && b < 1e-3 ? rest : [x - a, y - b, w + 2 * a, h + 2 * b].map((v) => v.toFixed(3));
          names.forEach((n, i) => box.setAttribute(n, now[i]));
        },
      });
    },
  },
}
