export default {
  // 158. chat-collapse (opposing diagonal arrows pull inward cleanly without colliding — opposite of chat-expand)
  "chat-collapse": {
    rung: 1,
    motionClass: "directional",
    means: "a collapse-chat toggle: opposing arrows pull inward",
    says: "Both diagonal arrows pull cleanly inward toward center, hold a tight calm breath without colliding, and spring back.",
    whyRung: "Arrowheads pull inward along their exact diagonal with shafts following and zero wind-up — exact opposite of chat-expand.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [shafts, headBL, headTR] = [...svg.querySelectorAll("path")];
      if (!shafts || !headBL || !headTR) return;
      // Head corners (10,14)/(14,10): 0.8u per axis leaves a 3.39u centreline gap (1.4u of white).
      const { tip, tail } = followPair(0.8, { out: 165, hold: 155, lag: 24 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shafts.setAttribute(
            "d",
            `M${f2(10 + dTip)} ${f2(14 - dTip)} L${f2(4 + dTail)} ${f2(20 - dTail)} M${f2(14 - dTip)} ${f2(10 + dTip)} L${f2(20 - dTail)} ${f2(4 + dTail)}`
          );
          headBL.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(dTip)}px, ${f2(-dTip)}px)`;
          headTR.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(-dTip)}px, ${f2(dTip)}px)`;
        },
      });
    },
  },
}
