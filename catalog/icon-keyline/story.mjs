export default {
  // 67. icon-keyline — 4 orthogonal crosshairs and an inner keyline construction circle draw from center and hold on hover
  "icon-keyline": {
    rung: 2,
    motionClass: "signals",
    means: "an icon keyline grid: construction guides align to the center",
    says: "Four hairline crosshairs and a concentric keyline ring draw outward around the center dot and stay visible on hover.",
    whyRung: "Revealing orthogonal axes plus the keyline circle makes the geometric grid unmistakable at 24 px (L-14, L-59).",
    holds: true,
    duration: 420,
    animate(svg, ctx) {
      const dot = svg.querySelector("circle");
      const axes = [
        "M12 12 L12 4",
        "M12 12 L20 12",
        "M12 12 L12 20",
        "M12 12 L4 12",
      ];
      axes.forEach((d, idx) => {
        const line = addExtra(svg, "path", {
          d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.2",
          "stroke-opacity": "0.55",
          "stroke-linecap": "round",
        });
        if (dot) svg.insertBefore(line, dot);
        ctx.draw(line, { duration: 220, delay: idx * 25, mode: "appear" });
      });

      const keyCircle = addExtra(svg, "path", {
        d: "M12 5.6 A6.4 6.4 0 1 1 11.99 5.6 Z",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.1",
        "stroke-opacity": "0.45",
      });
      if (dot) svg.insertBefore(keyCircle, dot);
      ctx.draw(keyCircle, { duration: 300, delay: 90, mode: "appear" });
    },
  },
}
