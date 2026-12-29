export default {
  // 91. music-2 (beamed eighth notes play an articulated 1-2 syncopated beat, beam tilting live!)
  "music-2": {
    rung: 1,
    motionClass: "gestures",
    means: "beamed eighth notes: two notes play in rhythm",
    says: "The left note rises on beat one and tilts the connected beam, then the right note answers on beat two with a brief accented hold before both settle.",
    whyRung: "Exploiting the real two-notehead and beam anatomy shows rhythm far more truthfully than a rigid whole-glyph tilt (L-52, L-59).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const beam = svg.querySelector("path");
      const notes = [...svg.querySelectorAll("circle")];
      if (!beam || notes.length < 2) return;
      const [note1, note2] = notes;
      // The 16 px master has its stems at other x positions, so read them from the drawing.
      const x1 = beam.getPointAtLength(0).x.toFixed(2);
      const x2 = beam.getPointAtLength(beam.getTotalLength()).x.toFixed(2);

      const dy1Track = breathe(-2.0, { at: 0, out: 170, hold: 90, back: 280, outEase: "out", backEase: "inOut" });
      const dy2Track = breathe(-1.7, { at: 150, out: 170, hold: 130, back: 280, outEase: "out", backEase: "inOut" });

      ctx.morph({
        duration: 780,
        onUpdate(_u, ms) {
          const dy1 = dy1Track(ms);
          const dy2 = dy2Track(ms);
          note1.setAttribute("cy", (18 + dy1).toFixed(2));
          note2.setAttribute("cy", (16 + dy2).toFixed(2));
          beam.setAttribute(
            "d",
            `M${x1} ${(18 + dy1).toFixed(2)}V${(5 + dy1).toFixed(2)}L${x2} ${(3 + dy2).toFixed(2)}V${(16 + dy2).toFixed(2)}`
          );
        },
      });
    },
  },
}
