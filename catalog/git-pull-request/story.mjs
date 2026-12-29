export default {
  // 60. git-pull-request (trunk holds; PR route travels upward & left from feature node toward target node + merge dot pulse)
  "git-pull-request": {
    rung: 2,
    motionClass: "drawing",
    means: "a pull request: an incoming branch routes upward and left into the target branch",
    says: "The nodes and main branch hold steady while the request route pulls back toward the feature node, then runs up and round the corner with its arrowhead riding the tip, and the target node fills solid for a beat.",
    whyRung: "The glyph's own route and arrowhead act out the request travelling from the feature commit into the target (the head turns the corner with the stroke, never blanks); the target node's counter fills solid as it arrives.",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const nodes = kids.filter((el) => el.tagName.toLowerCase() === "circle");
      const prEl = kids.filter((el) => el.tagName.toLowerCase() === "path").find((p) => splitPathCount(p) > 1);
      if (!prEl || nodes.length < 2) return;
      const subs = explodePath(prEl);
      const lens = subs.map((s) => s.getTotalLength());
      const route = subs[lens.indexOf(Math.max(...lens))];
      const arrow = subs.find((s) => s !== route);
      const L = route.getTotalLength();
      const at = (s) => route.getPointAtLength(Math.max(0, Math.min(L, s)));
      const tip = at(L);
      const angleAt = (s) => {
        // Trailing chord: 3u at rest (the straight end), up to 4.5u in the bend, so the wings ride clear of the curve.
        const a = at(s - Math.min(4.5, 3 + 0.9 * (L - s)));
        const b = at(s);
        return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      };
      const restAngle = angleAt(L);
      // Target = node nearest the route tip.
      const centre = (n) => [Number(n.getAttribute("cx")), Number(n.getAttribute("cy"))];
      const dist = (n) => Math.hypot(centre(n)[0] - tip.x, centre(n)[1] - tip.y);
      const target = dist(nodes[0]) < dist(nodes[1]) ? nodes[0] : nodes[1];

      const reach = timeline([[0, 1], [130, 0.5, "out"], [170, 0.5], [400, 1, "inOut"]]);
      strokeSpan(route, ctx, (ms) => [0, reach(ms)], { duration: 700 });
      const head = arrow ? wrapPart(arrow, [tip.x, tip.y]) : null;
      if (head) {
        ctx.morph({
          duration: 700,
          onUpdate(_u, ms) {
            const b = reach(ms);
            if (b >= 1 - 1e-4) {
              head.style.transform = "";
              return;
            }
            const p = at(b * L);
            let rot = angleAt(b * L) - restAngle;
            rot = ((rot + 540) % 360) - 180;
            head.style.transform = `translate(${(p.x - tip.x).toFixed(3)}px, ${(p.y - tip.y).toFixed(3)}px) rotate(${rot.toFixed(2)}deg)`;
          },
        });
      }
      fillNode(c, target, ctx, { at: 370, duration: 700 });
    },
  },
}
