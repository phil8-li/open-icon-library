export default {
  // 58. git-branch (trunk holds whole; branch curve grows true upward from trunk (6,15) to head (15,6) + commit dot pulse)
  "git-branch": {
    rung: 2,
    motionClass: "drawing",
    means: "a git branch: a new branch splits upward from the main trunk",
    says: "The trunk and both nodes hold whole while the branch pulls back toward the trunk, grows out again to the head commit, and the head node fills solid for a beat.",
    whyRung: "Branching is drawn from the glyph's own branch stroke in root-to-head order (a stub always stays at the root, no blank); the head node's own counter fills solid as the commit lands, then empties.",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const paths = kids.filter((el) => el.tagName.toLowerCase() === "path");
      const nodes = kids.filter((el) => el.tagName.toLowerCase() === "circle");
      if (paths.length < 2 || nodes.length < 2) return;
      const [branch, trunk] = paths;
      const centre = (n) => [Number(n.getAttribute("cx")), Number(n.getAttribute("cy"))];
      // Root node = the one the trunk runs into; head node = the other one.
      const tL = trunk.getTotalLength();
      const tEnds = [trunk.getPointAtLength(0), trunk.getPointAtLength(tL)];
      const nearTrunk = (n) => Math.min(...tEnds.map((p) => Math.hypot(p.x - centre(n)[0], p.y - centre(n)[1])));
      const head = nearTrunk(nodes[0]) > nearTrunk(nodes[1]) ? nodes[0] : nodes[1];
      const headAtStart = startsNear(branch, centre(head));
      // Head end retracts toward the root (78%), pauses, and regrows to the head.
      const cut = timeline([[0, 0], [110, 0.78, "out"], [150, 0.78], [380, 0, "out"]]);
      strokeSpan(branch, ctx, (ms) => (headAtStart ? [cut(ms), 1] : [0, 1 - cut(ms)]), { duration: 700 });
      fillNode(c, head, ctx, { at: 340, duration: 700 });
    },
  },
}
