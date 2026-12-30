export default {
  // 55. folder-open (the file inside lifts up out of the open pocket, in front of the back panel)
  "folder-open": {
    rung: 2,
    motionClass: "containers",
    means: "an open folder: the file inside lifts out",
    says: "The open folder holds still while a sheet rises out from behind the front pocket, in front of the back panel, and stays lifted while hovered.",
    whyRung: "An open folder shows its contents: one added sheet in the glyph's own 2u ink emerges from behind the pocket, occluded by flat masks (no tint, no moving pocket).",
    holds: true,
    duration: 360,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const backTab = paths[0];
      const frontPocket = paths[1];
      if (!backTab || !frontPocket) return;
      const pb = frontPocket.getBBox();
      // Sheet stands under the back panel's flat top edge, clear of the tab bump on the left; its
      // sides start below the pocket's top edge so it emerges from inside the folder.
      const x0 = pb.x + pb.width * 0.47;
      const x1 = pb.x + pb.width * 0.84;
      const base = pb.y + 4;
      const restTop = pb.y + 2.5;
      const liftTop = Math.max(4.6, pb.y - 6);

      // The back panel is cut away where the sheet stands in front of it.
      const { id: backMaskId, mask: backMask } = addMask(svg, { x: -2, y: -2, width: 28, height: 28 });
      const backWrap = document.createElementNS(SVG_NS, "g");
      backWrap.dataset.fxPart = "true";
      backWrap.setAttribute("mask", `url(#${backMaskId})`);
      svg.insertBefore(backWrap, backTab);
      backWrap.appendChild(backTab);
      // The back panel disappears exactly behind the sheet's own filled silhouette (+ its stroke).
      const backCut = addExtra(backMask, "path", { d: "", fill: "black", stroke: "black", "stroke-width": "2", "stroke-linejoin": "round" });

      // The sheet is hidden wherever the front pocket covers it.
      const { id: docMaskId, mask: docMask } = addMask(svg, { x: -2, y: -2, width: 28, height: 28 });
      addExtra(docMask, "path", { d: frontPocket.getAttribute("d") || "", fill: "black", stroke: "black", "stroke-width": "2" });
      const docWrap = document.createElementNS(SVG_NS, "g");
      docWrap.dataset.fxPart = "true";
      docWrap.setAttribute("mask", `url(#${docMaskId})`);
      svg.insertBefore(docWrap, frontPocket);
      const sheet = addExtra(docWrap, "path", { d: "", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" });

      const lift = settle(1, { from: 0, spring: MOTION.paper, within: 340 });
      ctx.morph({
        duration: 360,
        onUpdate(_u, ms) {
          const k = Math.max(0, lift(ms));
          const top = lerp(restTop, liftTop, k);
          const d = `M${f2(x0)} ${f2(base)}V${f2(top + 1.5)}a1.5 1.5 0 0 1 1.5-1.5h${f2(x1 - x0 - 3)}a1.5 1.5 0 0 1 1.5 1.5V${f2(base)}`;
          sheet.setAttribute("d", d);
          backCut.setAttribute("d", k > 0.001 ? `${d}Z` : "");
        },
      });
    },
  },
}
