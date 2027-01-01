export default {
  // keyboard-hide: the bottom edge holds while the top edge and the keys sink behind it
  "keyboard-hide": {
    rung: 1,
    motionClass: "mechanical",
    means: "a keyboard above a down arrow: the keyboard goes away",
    says: "The arrow dips first. The top edge and the keys follow it down behind the bottom edge until only a thin bar is left, then the keyboard comes back up.",
    whyRung: "Hiding the keyboard means it sinks out of view, and its own frame and keys can do that. The bottom edge stays still, so you can see where it went.",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const parts = [...shapeContainer(svg).children];
      const frame = parts[0];
      const arrow = parts[parts.length - 1];
      const keycaps = parts.slice(1, -1);
      if (frame?.tagName.toLowerCase() !== "rect" || !keycaps.length) throw new Error("Expected a keyboard frame, keys and an arrow");
      const [x, y, width, height, rx] = ["x", "y", "width", "height", "rx"].map((name) => Number(frame.getAttribute(name)));
      const rest = ["y", "height", "rx"].map((name) => [name, frame.getAttribute(name)]);
      const floor = y + height;
      // The keys are cut off at the bottom edge, so they never show below the frame.
      const clip = wrapPart(keycaps, [12, 12]);
      clip.setAttribute("clip-path", `url(#${addClipRect(svg, x, y, width, height)})`);
      const caps = wrapPart(keycaps, [12, 12]);
      // 8u leaves a bar 4u high with 2u of paper inside it: still a shape at 16 px.
      const sink = keys([[0, 0], [50, 0], [300, height - 4], [440, height - 4], [800, 0]], "inOut");
      const dip = keys([[0, 0], [180, 0.6], [440, 0.6], [700, 0]], "inOut");
      ctx.morph({
        duration: 800,
        onUpdate(_u, ms) {
          const dy = sink(ms);
          if (dy === 0) {
            for (const [name, value] of rest) frame.setAttribute(name, value);
          } else {
            frame.setAttribute("y", (y + dy).toFixed(3));
            frame.setAttribute("height", (floor - y - dy).toFixed(3));
            frame.setAttribute("rx", Math.min(rx, (height - dy) / 2).toFixed(3));
          }
        },
      });
      ctx.track(caps, { y: sink }, 800);
      ctx.track(wrapPart(arrow, [12, 20]), { y: dip }, 800);
    },
  },
}
