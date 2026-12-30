export default {
  // 36. contact-round (portrait leans in and tilts warmly inside the held circular badge clip!)
  "contact-round": {
    rung: 1,
    motionClass: "drawing",
    means: "a contact badge: a person inside a circular portrait frame",
    says: "The ring holds still while the person greets: the head lifts slightly and tilts about the neck as the shoulders rise a little, pause, and settle back.",
    whyRung: "The portrait's own head and shoulders act (shoulder ends stay welded to the ring, head keeps >=1u clear of the ring), so no frame motion or added marks are needed.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const shoulders = kids.find((el) => el.tagName.toLowerCase() === "path");
      const circles = kids.filter((el) => el.tagName.toLowerCase() === "circle");
      if (!shoulders || circles.length < 2) return;
      const r = (el) => Number(el.getAttribute("r"));
      const head = r(circles[0]) < r(circles[1]) ? circles[0] : circles[1];
      const hx = Number(head.getAttribute("cx"));
      const hy = Number(head.getAttribute("cy"));
      const hr = r(head);
      const k = timeline([[0, 0], [180, 1, "out"], [340, 1], [600, 0, "inOut"]]);
      // Head pivots about its neck point (just below the chin).
      const headG = wrapPart(head, [hx, hy + hr + 0.5]);
      ctx.track(headG, { y: (ms) => -0.5 * k(ms), rotate: (ms) => 12 * k(ms) }, 680);
      // Shrug: the shoulder curve's middle rises while its ends stay on the ring.
      const L = shoulders.getTotalLength();
      const p0 = shoulders.getPointAtLength(0);
      const p1 = shoulders.getPointAtLength(L);
      const top = shoulders.getPointAtLength(L / 2);
      const restD = shoulders.getAttribute("d");
      const mx = (p0.x + p1.x) / 2;
      const half = (p1.x - p0.x) / 2;
      ctx.morph({
        duration: 680,
        onUpdate(_u, ms) {
          const v = k(ms);
          if (v <= 1e-3) {
            shoulders.setAttribute("d", restD);
            return;
          }
          const ty = top.y - 0.8 * v;
          const cy = lerp(p0.y, ty, 0.68);
          const d = `M${p0.x} ${p0.y}C${(mx - half * 0.74).toFixed(3)} ${cy.toFixed(3)} ${(mx - half * 0.41).toFixed(3)} ${ty.toFixed(3)} ${mx} ${ty.toFixed(3)}S${(mx + half * 0.74).toFixed(3)} ${cy.toFixed(3)} ${p1.x} ${p1.y}`;
          shoulders.setAttribute("d", d);
        },
      });
    },
  },
}
