export default {
  // 70. invite-person (plus grows arm by arm; person leans warmly toward the invitation)
  "invite-person": {
    rung: 1,
    motionClass: "rotational",
    means: "an invite-person action: the plus grows and the person welcomes a new member",
    says: "The plus badge reaches outward arm by arm while the person leans warmly toward it and settles back.",
    whyRung: "Coupled 2-body action (L-52): the plus initiates the invite and the person answers with a gentle welcoming tilt.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // kids: 0=shoulders, 1=head, 2=plus vertical (M19 16v6), 3=plus horizontal (M22 19h-6)
      const person = wrapPart([kids[0], kids[1]], [10, 21]);
      const vBar = kids[2];
      const hBar = kids[3];
      if (!vBar || !hBar) return;

      animatePlusArms(ctx, { hBar, vBar, cx: 19, cy: 19, baseHalf: 3, peakDelta: 0.45, duration: 680 });
      ctx.track(
        person,
        {
          rotate: breathe(5.5, {
            at: 60,
            out: 190,
            hold: 130,
            back: 300,
            outEase: "out",
            backEase: "inOut",
          }),
        },
        720
      );
    },
  },
}
