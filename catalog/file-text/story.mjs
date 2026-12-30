export default {
  // 50. file-text (page holds steady; both lines clear cleanly and write left to right led by a crisp flat nib bead)
  "file-text": {
    rung: 3,
    motionClass: "drawing",
    means: "a text document: lines of text write onto the page",
    says: "The page frame holds steady while the two text lines clear and write left to right at matched velocity led by a crisp flat nib.",
    whyRung: "Writing lines onto a steady page is a drawing act (L-12, L-52); clearing together and leading with a flat nib keeps writing legible at 20 px.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const lines = explodePath(paths[2]);
      if (lines.length < 2) return;
      const l0 = lines[0].getTotalLength();
      const l1 = lines[1].getTotalLength();
      const nib = addExtra(svg, "circle", { cx: "7.5", cy: "14", r: "0", fill: "currentColor", stroke: "none" });

      ctx.cleanups.push(() => {
        for (const el of lines) {
          el.style.strokeDasharray = "";
          el.style.strokeDashoffset = "";
          el.style.opacity = "";
        }
      });

      ctx.morph({
        duration: 820,
        onUpdate(_u, ms) {
          // Line 0 (len 9): retract 0..85, empty 85..125, write 125..405
          if (ms <= 0 || ms >= 810) {
            lines[0].style.strokeDasharray = "";
            lines[0].style.strokeDashoffset = "";
            lines[0].style.opacity = "1";
          } else if (ms < 85) {
            const k = EASES.out(ms / 85);
            lines[0].style.opacity = "1";
            lines[0].style.strokeDasharray = `${l0} ${l0 + 6}`;
            lines[0].style.strokeDashoffset = `${(-l0 * k).toFixed(2)}`;
          } else if (ms < 125) {
            lines[0].style.opacity = "0";
          } else if (ms < 405) {
            const p = EASES.soft((ms - 125) / 280);
            lines[0].style.opacity = "1";
            lines[0].style.strokeDasharray = `${l0} ${l0 + 6}`;
            lines[0].style.strokeDashoffset = `${(l0 * (1 - p)).toFixed(2)}`;
          } else {
            lines[0].style.strokeDasharray = "";
            lines[0].style.strokeDashoffset = "";
            lines[0].style.opacity = "1";
          }

          // Line 1 (len 6): retract 30..115, empty 115..425, write 425..635
          if (ms <= 30 || ms >= 810) {
            lines[1].style.strokeDasharray = "";
            lines[1].style.strokeDashoffset = "";
            lines[1].style.opacity = "1";
          } else if (ms < 115) {
            const k = EASES.out((ms - 30) / 85);
            lines[1].style.opacity = "1";
            lines[1].style.strokeDasharray = `${l1} ${l1 + 6}`;
            lines[1].style.strokeDashoffset = `${(-l1 * k).toFixed(2)}`;
          } else if (ms < 425) {
            lines[1].style.opacity = "0";
          } else if (ms < 635) {
            const p = EASES.soft((ms - 425) / 210);
            lines[1].style.opacity = "1";
            lines[1].style.strokeDasharray = `${l1} ${l1 + 6}`;
            lines[1].style.strokeDashoffset = `${(l1 * (1 - p)).toFixed(2)}`;
          } else {
            lines[1].style.strokeDasharray = "";
            lines[1].style.strokeDashoffset = "";
            lines[1].style.opacity = "1";
          }

          // Flat ink writing nib rides line 0 -> hops to line 1 -> holds calm Ma -> recedes
          if (ms >= 125 && ms < 405) {
            const p = EASES.soft((ms - 125) / 280);
            const pt = lines[0].getPointAtLength(p * l0);
            const rad = p < 0.14 ? lerp(0.9, 1.55, p / 0.14) : 1.55;
            nib.setAttribute("cx", pt.x.toFixed(2));
            nib.setAttribute("cy", pt.y.toFixed(2));
            nib.setAttribute("r", rad.toFixed(2));
          } else if (ms >= 405 && ms < 425) {
            nib.setAttribute("r", "0");
          } else if (ms >= 425 && ms < 635) {
            const p = EASES.soft((ms - 425) / 210);
            const pt = lines[1].getPointAtLength(p * l1);
            nib.setAttribute("cx", pt.x.toFixed(2));
            nib.setAttribute("cy", pt.y.toFixed(2));
            nib.setAttribute("r", "1.55");
          } else if (ms >= 635 && ms < 735) {
            const pt = lines[1].getPointAtLength(l1);
            nib.setAttribute("cx", pt.x.toFixed(2));
            nib.setAttribute("cy", pt.y.toFixed(2));
            nib.setAttribute("r", "1.55");
          } else if (ms >= 735 && ms < 810) {
            const k = EASES.out((ms - 735) / 75);
            const pt = lines[1].getPointAtLength(l1);
            nib.setAttribute("cx", pt.x.toFixed(2));
            nib.setAttribute("cy", pt.y.toFixed(2));
            nib.setAttribute("r", lerp(1.55, 0, k).toFixed(2));
          } else {
            nib.setAttribute("r", "0");
          }
        },
      });
    },
  },
}
