export default {
  // 149. users (teammates gather together with live pure-flat <mask> shoulder occlusion)
  users: {
    rung: 1,
    motionClass: "gestures",
    means: "a group of users: teammates gather closer together",
    says: "The front person shifts gently inward while the companion steps smoothly in behind their masked silhouette, holds at the gathered beat, and eases back to rest.",
    whyRung: "Two independent people move together using a live flat <mask> so the back shoulder tucks cleanly behind the front person with zero stroke clash or edge clipping (L-33, L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      if (kids.length < 4) return;

      const frontUser = wrapPart([kids[0], kids[3]], [9, 14]);
      const backUser = wrapPart([kids[1], kids[2]], [19, 14]);

      // Untransformed stationary mask host in root viewBox coordinates so the mask does NOT inherit
      // backUser's own translation (fixes P2.5 coordinate-space bug).
      const { id: maskId, mask } = addMask(svg, { baseFill: "white" });
      const maskFrontG = addExtra(mask, "g", {});
      // The occluder is the front person's OWN silhouette, filled and widened by a 5u stroke, so the back
      // person always keeps 1.5u of white around the front person (no hard-coded old shapes, no halos).
      for (const el of [kids[0], kids[3]]) {
        const copy = el.cloneNode(false);
        copy.setAttribute("fill", "black");
        copy.setAttribute("stroke", "black");
        copy.setAttribute("stroke-width", "5");
        copy.setAttribute("stroke-linejoin", "round");
        maskFrontG.appendChild(copy);
      }
      const backMaskHost = document.createElementNS("http://www.w3.org/2000/svg", "g");
      backMaskHost.dataset.fxPart = "true";
      backMaskHost.setAttribute("mask", `url(#${maskId})`);
      backUser.parentNode.insertBefore(backMaskHost, backUser);
      backMaskHost.appendChild(backUser);

      const frontX = breathe(0.85, { at: 0, out: 210, hold: 190, back: 280, outEase: "out", backEase: "inOut" });
      const backX = breathe(-1.85, { at: 45, out: 210, hold: 190, back: 280, outEase: "out", backEase: "inOut" });
      const backY = breathe(-0.55, { at: 45, out: 170, hold: 190, back: 260, outEase: "out", backEase: "inOut" });

      ctx.morph({
        duration: 780,
        onUpdate(_u, ms) {
          const fx = frontX(ms);
          const bx = backX(ms);
          const by = backY(ms);
          frontUser.setAttribute("transform", `translate(${fx.toFixed(2)} 0)`);
          maskFrontG.setAttribute("transform", `translate(${fx.toFixed(2)} 0)`);
          backUser.setAttribute("transform", `translate(${bx.toFixed(2)} ${by.toFixed(2)})`);
        },
      });
    },
  },
}
