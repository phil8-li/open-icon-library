export default {
  waveform: {
    rung: 1,
    motionClass: "signals",
    means: "a waveform: a pulse travels through the signal",
    says: "The short bars rise and the tall ones recede, left to right. The crest crosses the centre, then the original wave returns.",
    whyRung: "Only the endpoints move. The five strokes keep their own lanes and weight on both masters.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const paths = [...shapeContainer(svg).querySelectorAll("path")];
      if (paths.length !== 5) throw new Error("Expected five waveform bars");
      const bars = paths.map((path, i) => {
        const rest = path.getAttribute("d");
        const [, x, y, height] = rest.match(/^M([\d.]+) ([\d.]+)v([\d.]+)$/);
        const delay = 40 * i;
        const reach = [3, -4, 5, -3, 3][i];
        const pulse = keys([[0, 0], [200, reach], [310, reach], [520, -0.1 * reach], [600, 0]], "inOut");
        return (ms) => {
          const d = pulse(ms - delay);
          path.setAttribute("d", d === 0 ? rest : `M${x} ${(Number(y) - d).toFixed(3)}v${(Number(height) + 2 * d).toFixed(3)}`);
        };
      });
      ctx.morph({
        duration: 760,
        onUpdate(_u, ms) {
          for (const bar of bars) bar(ms);
        },
      });
    },
  },
}
