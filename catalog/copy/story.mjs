export default {
  // 38. copy (front duplicate sheet peels cleanly off the back original)
  copy: {
    rung: 1,
    motionClass: "containers",
    means: "copy sheets: a duplicate peels off the stack",
    says: "The original back sheet holds steady while the front copy slides down-right off it with a slight paper tilt, pauses apart, and settles back.",
    whyRung: "Peeling the front sheet off the anchored back sheet unmistakably reads as duplication (L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      // The front sheet is the closed shape (rect, or the first path when the sheet is drawn as paths).
      const front = kids.find((el) => el.tagName.toLowerCase() === "rect") || kids[0];
      if (!front) return;
      const fb = front.getBBox();
      const sheet = wrapPart(front, [fb.x + fb.width / 2, fb.y + fb.height / 2]);
      // The duplicate slides down-right off the original (away from the back sheet's open corner),
      // with a slight paper tilt: 1.25u per axis keeps its corner ink inside the viewBox.
      const peel = arcLunge([1.25, 1.25], { bend: 0.4, out: 190, hold: 165, ease: "out", spring: MOTION.paper });
      ctx.track(
        sheet,
        {
          x: peel.x,
          y: peel.y,
          rotate: lunge(3, { at: 35, anticipate: 0, out: 195, hold: 155, ease: "out", spring: MOTION.paper }),
        },
        780
      );
    },
  },
}
