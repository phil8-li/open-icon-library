export default {
  // 14. brain-circuit (brain holds whole; cortical fold sparks midline, crisp neural pulses sweep all 4 traces, split at (16,8), and fire all 4 outer nodes with a calm Ma apex beat)
  "brain-circuit": {
    rung: 2,
    motionClass: "drawing",
    means: "a neural circuit: impulses fire outward from the brain into its nodes",
    says: "The brain holds whole while a cortical spark launches flat neural pulses outward along the circuit paths, splitting at the junction to fire all four terminal nodes with a calm apex beat.",
    whyRung: "Impulses ignite inside the cortex, sweep visibly outward along each trace with crisp flat pulse beads, split physically at the real T-junction, and hold a calm Ma beat across all four fired terminals (L-09, L-46, L-59, L-61).",
    holds: false,
    duration: 900,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const circles = [...svg.querySelectorAll("circle")];
      // paths[1]: inner cortical fold (9,13) -> (12,9) feeding the midline
      // paths[7]: M12 8h8 -> circles[3] (20,8)
      // paths[5]: M12 13h4 -> circles[0] (16,13)
      // paths[8]: M16 8V5a2 2 0 0 1 2-2 -> circles[1] (18,3) [splits physically at T-junction (16,8)]
      // paths[6]: M12 18h6a2 2 0 0 1 2 2v1 -> circles[2] (20,21)
      const foldEl = paths[1];
      const foldLen = foldEl && typeof foldEl.getTotalLength === "function" ? foldEl.getTotalLength() : 0;
      const foldDot = foldLen
        ? addExtra(svg, "circle", { cx: "9", cy: "13", r: "0", fill: "currentColor", stroke: "none" })
        : null;

      const routes = [
        { el: paths[7], node: circles[3], rStart: 20, rEnd: 100, dStart: 115, dEnd: 385 },
        { el: paths[5], node: circles[0], rStart: 55, rEnd: 130, dStart: 145, dEnd: 345 },
        { el: paths[8], node: circles[1], rStart: 80, rEnd: 160, dStart: 240, dEnd: 465 },
        { el: paths[6], node: circles[2], rStart: 100, rEnd: 185, dStart: 200, dEnd: 515 },
      ]
        .filter((r) => r.el && typeof r.el.getTotalLength === "function")
        .map((r) => {
          const len = r.el.getTotalLength();
          const endPt = r.el.getPointAtLength(len);
          return {
            ...r,
            len,
            endPt,
            dot: addExtra(svg, "circle", {
              cx: endPt.x.toFixed(2),
              cy: endPt.y.toFixed(2),
              r: "0",
              fill: "currentColor",
              stroke: "none",
            }),
          };
        });

      if (!routes.length) return;

      ctx.cleanups.push(() => {
        if (foldEl) {
          foldEl.style.strokeDasharray = "";
          foldEl.style.strokeDashoffset = "";
          foldEl.style.opacity = "";
        }
        for (const r of routes) {
          r.el.style.strokeDasharray = "";
          r.el.style.strokeDashoffset = "";
          r.el.style.opacity = "";
          if (r.node) r.node.style.opacity = "";
        }
      });

      const holdUntil = 720;
      const settleEnd = 890;

      ctx.morph({
        duration: 900,
        onUpdate(_u, ms) {
          // 1. Cortical fold sparks into midline (9,13) -> (12,9)
          if (foldEl && foldLen && foldDot) {
            if (ms <= 0 || ms >= 265) {
              foldEl.style.strokeDasharray = "";
              foldEl.style.strokeDashoffset = "";
              foldEl.style.opacity = "1";
              foldDot.setAttribute("r", "0");
            } else if (ms < 70) {
              const k = EASES.out(ms / 70);
              foldEl.style.opacity = "1";
              foldEl.style.strokeDasharray = `${foldLen} ${foldLen + 6}`;
              foldEl.style.strokeDashoffset = `${(-foldLen * k).toFixed(2)}`;
              foldDot.setAttribute("r", "0");
            } else if (ms < 85) {
              foldEl.style.opacity = "0";
              foldDot.setAttribute("r", "0");
            } else {
              const p = EASES.soft((ms - 85) / (265 - 85));
              foldEl.style.opacity = "1";
              foldEl.style.strokeDasharray = `${foldLen} ${foldLen + 6}`;
              foldEl.style.strokeDashoffset = `${(foldLen * (1 - p)).toFixed(2)}`;
              const pt = foldEl.getPointAtLength(p * foldLen);
              const rad = p > 0.8 ? lerp(1.55, 0, (p - 0.8) / 0.2) : 1.55;
              foldDot.setAttribute("cx", pt.x.toFixed(2));
              foldDot.setAttribute("cy", pt.y.toFixed(2));
              foldDot.setAttribute("r", rad.toFixed(2));
            }
          }

          // 2. Circuit traces sweep outward and fire outer terminal nodes
          for (const r of routes) {
            if (ms <= r.rStart || ms >= settleEnd) {
              r.el.style.strokeDasharray = "";
              r.el.style.strokeDashoffset = "";
              r.el.style.opacity = "1";
              if (r.node) r.node.style.opacity = "1";
              r.dot.setAttribute("r", "0");
              continue;
            }
            if (ms < r.rEnd) {
              const k = EASES.out((ms - r.rStart) / (r.rEnd - r.rStart));
              r.el.style.opacity = "1";
              r.el.style.strokeDasharray = `${r.len} ${r.len + 6}`;
              r.el.style.strokeDashoffset = `${(-r.len * k).toFixed(2)}`;
              if (r.node) r.node.style.opacity = (1 - k).toFixed(3);
              r.dot.setAttribute("r", "0");
            } else if (ms < r.dStart) {
              r.el.style.opacity = "0";
              if (r.node) r.node.style.opacity = "0";
              r.dot.setAttribute("r", "0");
            } else if (ms < r.dEnd) {
              const p = EASES.soft((ms - r.dStart) / (r.dEnd - r.dStart));
              r.el.style.opacity = "1";
              r.el.style.strokeDasharray = `${r.len} ${r.len + 6}`;
              r.el.style.strokeDashoffset = `${(r.len * (1 - p)).toFixed(2)}`;
              const pt = r.el.getPointAtLength(p * r.len);
              const rad = p < 0.14 ? lerp(1.1, 1.95, p / 0.14) : 1.95;
              r.dot.setAttribute("cx", pt.x.toFixed(2));
              r.dot.setAttribute("cy", pt.y.toFixed(2));
              r.dot.setAttribute("r", rad.toFixed(2));
              if (r.node) {
                r.node.style.opacity = p > 0.88 ? ((p - 0.88) / 0.12).toFixed(3) : "0";
              }
            } else {
              // Fired terminal node: crisp pop -> calm Ma apex beat -> smooth settle onto resting node
              r.el.style.strokeDasharray = "";
              r.el.style.strokeDashoffset = "";
              r.el.style.opacity = "1";
              if (r.node) r.node.style.opacity = "1";
              r.dot.setAttribute("cx", r.endPt.x.toFixed(2));
              r.dot.setAttribute("cy", r.endPt.y.toFixed(2));
              const popEnd = r.dEnd + 85;
              if (ms < popEnd) {
                const k = (ms - r.dEnd) / 85;
                const rad =
                  k < 0.45
                    ? lerp(1.95, 2.38, EASES.out(k / 0.45))
                    : lerp(2.38, 2.15, EASES.soft((k - 0.45) / 0.55));
                r.dot.setAttribute("r", rad.toFixed(2));
              } else if (ms <= holdUntil) {
                r.dot.setAttribute("r", "2.15");
              } else {
                const k = EASES.out((ms - holdUntil) / (settleEnd - holdUntil));
                const rad = lerp(2.15, 0, k);
                r.dot.setAttribute("r", rad <= 0.02 ? "0" : rad.toFixed(2));
              }
            }
          }
        },
      });
    },
  },
}
