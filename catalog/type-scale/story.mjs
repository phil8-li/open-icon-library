export default {
  // 145. type-scale (true baseline-pinned vertex morph at constant 2px stroke weight — zero scale(), zero hop!)
  "type-scale": {
    rung: 1,
    motionClass: "mechanical",
    means: "a typographic scale: two letters step cleanly between display and body size on a shared baseline",
    says: "Both letter A's stay planted on the baseline as the large A steps down to body size and the small A rises to display size, breathing before returning.",
    whyRung: "Morphing the actual straight-line letter vertices on the shared baseline shows true typographic scaling at constant stroke weight (L-33, L-59, L-61, L-62).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const [bigLegs, bigBar, smallLegs, smallBar] = [...svg.querySelectorAll("path")];
      if (!smallBar) return;
      // Read every rest vertex from the glyph itself (apex, feet, crossbar) so t=0 and the end
      // are the static drawing exactly, whatever the current geometry is.
      const letter = (legs, bar) => {
        const L = legs.getBBox();
        const B = bar.getBBox();
        const cx = L.x + L.width / 2;
        const base = L.y + L.height;
        const h = L.height;
        const ratio = L.width / 2 / h;
        const barK = (B.y - L.y) / h;
        // crossbar ends sit just inside the legs; keep that inset so rest is exact
        return { cx, base, h, ratio, barK, inset: B.width / 2 / (ratio * h * barK) };
      };
      const big = letter(bigLegs, bigBar);
      const small = letter(smallLegs, smallBar);
      // Peak: the big A drops to ~68% height with the small A's proportions; the small A rises to
      // ~94% of display height with the big A's proportions (the two letters swap voices).
      const bigPeakH = big.h - 0.325 * big.h;
      const smallPeakH = small.h + 0.58 * small.h;
      const curve = breathe(1, { out: 200, hold: 160, back: 280, outEase: "out", backEase: "inOut" });
      const f = (n) => n.toFixed(3);
      const draw = (legs, bar, L, h, ratio, barK) => {
        const hw = ratio * h;
        const top = L.base - h;
        const by = top + barK * h;
        const bhw = hw * barK * L.inset;
        legs.setAttribute("d", `M${f(L.cx - hw)} ${f(L.base)}L${f(L.cx)} ${f(top)}L${f(L.cx + hw)} ${f(L.base)}`);
        bar.setAttribute("d", `M${f(L.cx - bhw)} ${f(by)}H${f(L.cx + bhw)}`);
      };

      ctx.morph({
        duration: 720,
        onUpdate(_, ms) {
          const t = curve(ms);
          draw(bigLegs, bigBar, big, lerp(big.h, bigPeakH, t), lerp(big.ratio, small.ratio, t), lerp(big.barK, small.barK, t));
          draw(smallLegs, smallBar, small, lerp(small.h, smallPeakH, t), lerp(small.ratio, big.ratio, t), lerp(small.barK, big.barK, t));
        },
      });
    },
  },
}
