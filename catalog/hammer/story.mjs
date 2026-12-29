export default {
  // 62. hammer (pivots from the handle's end (read from the glyph), accelerates into a 12° strike, holds, eases home)
  hammer: {
    rung: 1,
    motionClass: "tools",
    means: "a hammer: it swings forward from its grip to strike",
    says: "The hammer swings forward from its grip, accelerating into a crisp strike, holds on impact, and eases home.",
    whyRung: "Moves immediately in the strike direction with zero wrong-way wind-up (L-43) about the exact grip pivot; a short sideways draw keeps the head inside the frame.",
    holds: false,
    duration: 660,
    animate(svg, ctx) {
      // Grip pivot = the furthest ink toward bottom-left (the handle's end), read from the glyph so
      // the rig survives redraws (it was (4.6, 20.7) on the rotated-group drawing).
      const shapes = [...svg.querySelectorAll("path,rect,circle,line,polyline")];
      let grip = null;
      for (const el of shapes) {
        const q = extremePoint(el, (x, y) => y - x);
        if (q && (!grip || q[1] - q[0] > grip[1] - grip[0])) grip = q;
      }
      const whole = wrapWhole(svg, grip || [4.6, 20.7]);
      // Strike: accelerate into impact at 210 ms (a swung head speeds up until it hits), hold the
      // contact pose to 300 ms, then ease back over 275 ms with no upward kick.
      const strike = (peak) => (ms) => {
        if (ms <= 0) return 0;
        if (ms < 210) {
          const u = ms / 210;
          return peak * (0.55 * u * u + 0.45 * EASES.inOut(u));
        }
        if (ms < 300) return peak;
        if (ms < 575) return peak * (1 - EASES.inOut((ms - 300) / 275));
        return 0;
      };
      ctx.track(whole, { rotate: strike(12), x: strike(-1.4) }, 660);
    },
  },
}
