export default {
  // 28. circle-stop — pure-flat SVG <mask> inner stop-detent press in place (L-54, L-61, works identically on any theme)
  "circle-stop": {
    rung: 1,
    motionClass: "signals",
    means: "a stop button: it is pressed",
    says: "The ring holds still while the solid stop key presses in: all four edges inset together by 1u, hold a beat, and spring back out to rest.",
    whyRung: "A stop key is pressed in place; moving the key's own edges inward in unison (a solid fill, no stroke to scale, no mask, no travel) is the press itself.",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const key = c.querySelector("rect");
      if (!key) return;
      const names = ["x", "y", "width", "height", "rx"];
      const restAttr = names.map((n) => key.getAttribute(n));
      const [x, y, w, h, rx] = restAttr.map((v) => Number(v) || 0);
      const inset = timeline([[0, 0], [100, 1, "out"], [230, 1], [390, 0, "inOut"]]);
      ctx.morph({
        duration: 600,
        onUpdate(_u, ms) {
          const d = inset(ms);
          if (d <= 1e-3) {
            names.forEach((n, i) => (restAttr[i] === null ? key.removeAttribute(n) : key.setAttribute(n, restAttr[i])));
            return;
          }
          key.setAttribute("x", (x + d).toFixed(3));
          key.setAttribute("y", (y + d).toFixed(3));
          key.setAttribute("width", Math.max(0.5, w - 2 * d).toFixed(3));
          key.setAttribute("height", Math.max(0.5, h - 2 * d).toFixed(3));
          if (rx) key.setAttribute("rx", Math.max(0.6, rx - 0.4 * d).toFixed(3));
        },
      });
    },
  },
}
