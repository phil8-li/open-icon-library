export default {
  // 123. shield-check
  "shield-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a verified shield: protection confirmed",
    says: "The shield holds firm while the checkmark's tip draws back partway (the downstroke, turn and most of the rise stay, so it never reads as a chevron or clock hands), pauses, and strikes up again to the tip.",
    whyRung: "Ticking a verification mark is a drawing act; re-striking only the rise keeps the tick legible in every frame while the shield holds solid (check family voice).",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const checkEl = [...c.children].filter((el) => el.tagName.toLowerCase() === "path").pop();
      if (!checkEl || checkEl === c.firstElementChild) return;
      tickRestrike(checkEl, ctx, { duration: 620, keepRatio: 0.7 });
    },
  },
}
