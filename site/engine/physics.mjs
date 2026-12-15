/**
 * Physical motion for icon parts — ported from icon-animation-skill (`iconPhysics.ts` + `actTracks.ts`).
 * Pure closed-form damped springs sampled every 10ms, landing on exact rest.
 */

export const PHYSICS_STEP_MS = 10;

export const SPRINGS = {
  brisk: { freq: 3.4, zeta: 0.55 },
  soft: { freq: 2.6, zeta: 0.6 },
  firm: { freq: 3.2, zeta: 0.85 },
  home: { freq: 2.2, zeta: 0.9 },
};

const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);
const smooth = (u) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};

const springEase = (u) => {
  const v = clamp01(u);
  const z = 0.5;
  const w = 9;
  const wd = w * Math.sqrt(1 - z * z);
  const s =
    1 -
    Math.exp(-z * w * v) * (Math.cos(wd * v) + ((z * w) / wd) * Math.sin(wd * v));
  return s + (1 - s) * smooth((v - 0.75) / 0.25);
};

export const EASES = {
  linear: clamp01,
  out: (u) => 1 - (1 - clamp01(u)) ** 3,
  inOut: (u) => (1 - Math.cos(Math.PI * clamp01(u))) / 2,
  soft: (u) => {
    const v = clamp01(u);
    return 0.5 * ((1 - Math.cos(Math.PI * v)) / 2) + 0.5 * (1 - (1 - v) ** 2);
  },
  spring: springEase,
  draw: (u) => 1 - (1 - clamp01(u)) ** 2,
};

const easeOf = (e, fallback = "out") =>
  typeof e === "function" ? (u) => e(clamp01(u)) : EASES[e ?? fallback];

const omegaOf = (s) => 2 * Math.PI * s.freq;
const dampedOmegaOf = (s) =>
  s.zeta < 1 ? omegaOf(s) * Math.sqrt(1 - s.zeta * s.zeta) : 0;

export function springResponse(s, x0, v0, t) {
  if (t <= 0) return x0;
  const w = omegaOf(s);
  const z = s.zeta;
  if (z < 1) {
    const wd = dampedOmegaOf(s);
    return (
      Math.exp(-z * w * t) *
      (x0 * Math.cos(wd * t) + ((v0 + z * w * x0) / wd) * Math.sin(wd * t))
    );
  }
  if (z === 1) return Math.exp(-w * t) * (x0 + (v0 + w * x0) * t);
  const r = w * Math.sqrt(z * z - 1);
  const r1 = -z * w + r;
  const r2 = -z * w - r;
  const c2 = (v0 - r1 * x0) / (r2 - r1);
  const c1 = x0 - c2;
  return c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
}

export function springEnvelope(s, x0, v0, t) {
  const w = omegaOf(s);
  const z = s.zeta;
  const tt = Math.max(0, t);
  if (z < 1) {
    return (
      Math.exp(-z * w * tt) *
      Math.hypot(x0, (v0 + z * w * x0) / dampedOmegaOf(s))
    );
  }
  if (z === 1) return Math.exp(-w * tt) * (Math.abs(x0) + Math.abs(v0 + w * x0) * tt);
  const r = w * Math.sqrt(z * z - 1);
  const r1 = -z * w + r;
  const r2 = -z * w - r;
  const c2 = (v0 - r1 * x0) / (r2 - r1);
  return (Math.abs(x0 - c2) + Math.abs(c2)) * Math.exp(r1 * tt);
}

export function settleMs(s, x0, v0 = 0) {
  const e0 = Math.max(springEnvelope(s, x0, v0, 0), 1e-6);
  const floor = Math.max(0.015 * e0, 0.01);
  let t = 0;
  while (t < 2400 && springEnvelope(s, x0, v0, t / 1000) > floor) t += 10;
  return Math.max(120, t);
}

export function settle(to, o = {}) {
  const from = o.from ?? 0;
  const at = o.at ?? 0;
  const s = o.spring ?? SPRINGS.brisk;
  const v0 = o.v0 ?? 0;
  const x0 = from - to;
  const within = o.within ?? settleMs(s, x0, v0);
  return (ms) => {
    const t = ms - at;
    if (t <= 0) return from;
    if (t >= within) return to;
    return (
      to +
      springResponse(s, x0, v0, t / 1000) *
        (1 - smooth((t - 0.7 * within) / (0.3 * within)))
    );
  };
}

/**
 * Directional lunge: moves immediately in the meaning's direction (L-43: zero wrong-way wind-up by default),
 * breathes cleanly at peak (L-61), and springs home on `SPRINGS.home` (or custom).
 */
export function lunge(to, o = {}) {
  const at = o.at ?? 0;
  const out = o.out ?? 170;
  const hold = o.hold ?? 130;
  const ant = o.anticipate ?? 0;
  const prep = ant ? o.prep ?? 36 : 0;
  const tA = at + prep;
  const tB = tA + out;
  const tC = tB + hold;
  const dip = -ant * to;
  const back = settle(0, { from: to, at: tC, spring: o.spring ?? SPRINGS.home });
  const drive = easeOf(o.ease, "soft");
  return (ms) => {
    if (ms <= at) return 0;
    if (ms < tA) return dip * EASES.inOut((ms - at) / prep);
    if (ms < tB) return dip + (to - dip) * drive((ms - tA) / out);
    if (ms < tC) return to;
    return back(ms);
  };
}

/**
 * Calm apex-held curve ("Ma" — L-61): glides smoothly to `to`, breathes at the defining silhouette beat for `hold` ms,
 * then returns smoothly to 0. Ideal for geometric reveals, eclipses, shutters, and lenses.
 */
export function breathe(to, o = {}) {
  const at = o.at ?? 0;
  const out = o.out ?? 220;
  const hold = o.hold ?? 200;
  const back = o.back ?? 260;
  const outEase = easeOf(o.outEase ?? o.ease, "out");
  const backEase = easeOf(o.backEase ?? o.ease, "inOut");
  const t1 = at + out;
  const t2 = t1 + hold;
  const t3 = t2 + back;
  return (ms) => {
    if (ms <= at || ms >= t3) return 0;
    if (ms < t1) return to * outEase((ms - at) / out);
    if (ms < t2) return to;
    return to * (1 - backEase((ms - t2) / back));
  };
}

/** Damped oscillation about 0 starting at full velocity and landing on exact 0. */
export function swing(o) {
  const period = o.period ?? 280;
  const decay = o.decay ?? 0.42;
  const cycles = o.cycles ?? 2.5;
  const at = o.at ?? 0;
  const end = cycles * period;
  const raw = (t) => decay ** (t / period) * Math.sin((2 * Math.PI * t) / period);
  let m = 0;
  for (let t = 0; t <= period / 2; t += 1) m = Math.max(m, Math.abs(raw(t)));
  const k = o.peak / (m || 1);
  return (ms) => {
    const t = ms - at;
    if (t <= 0 || t >= end) return 0;
    return k * raw(t) * (1 - smooth((t - (end - period / 2)) / (period / 2)));
  };
}

/** Move to a pose and hold (for `holds: true` stories). */
export function go(to, o = {}) {
  const at = o.at ?? 0;
  if (o.ease === "spring" && o.spring) return settle(to, { at, spring: o.spring });
  return keys(
    [
      [at, 0],
      [at + (o.dur ?? 260), to],
    ],
    o.ease ?? "out"
  );
}

/** Eased keyframe track. */
export function keys(points, ease = "out") {
  const p = [...points].sort((a, b) => a[0] - b[0]);
  const e = easeOf(ease, "out");
  return (ms) => {
    if (!p.length) return 0;
    if (ms <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++) {
      if (ms <= p[i][0]) {
        const span = p[i][0] - p[i - 1][0] || 1;
        return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * e((ms - p[i - 1][0]) / span);
      }
    }
    return p[p.length - 1][1];
  };
}

/** Elliptical roam track returning to rest. */
export function orbit(o) {
  const rx = o.rx;
  const ry = o.ry ?? o.rx;
  const a0 = ((o.start ?? -90) * Math.PI) / 180;
  const turns = o.turns ?? 1;
  const at = o.at ?? 0;
  const dur = o.dur ?? 740;
  const e = easeOf(o.ease, "soft");
  const pos = (u) => {
    const a = a0 + 2 * Math.PI * turns * e(u);
    return [rx * (Math.cos(a) - Math.cos(a0)), ry * (Math.sin(a) - Math.sin(a0))];
  };
  return {
    x: (ms) => (ms <= at || ms >= at + dur ? 0 : pos((ms - at) / dur)[0]),
    y: (ms) => (ms <= at || ms >= at + dur ? 0 : pos((ms - at) / dur)[1]),
  };
}

/** Calm constant-speed-then-linear-deceleration turn track (gear / refresh). */
export function calmTurn(deg, dur, at = 0) {
  // Constant speed for the first 45% of window, then smooth quadratic deceleration to exact `deg`.
  const cruise = 0.45;
  // ∫0..cruise v dt + ∫cruise..1 v*(1 - (t-cruise)/(1-cruise)) dt = v * (cruise + (1 - cruise)/2) = deg
  const v = deg / (cruise + (1 - cruise) / 2);
  return (ms) => {
    const u = clamp01((ms - at) / dur);
    if (u <= 0) return 0;
    if (u >= 1) return deg;
    if (u <= cruise) return v * u;
    const rem = (u - cruise) / (1 - cruise);
    return v * cruise + v * (1 - cruise) * (rem - 0.5 * rem * rem);
  };
}

export const ZERO = () => 0;

export const cssNum = (v) => {
  const r = Math.round(v * 1000) / 1000;
  return r === 0 ? "0" : String(r);
};

export function transformStr(x, y, deg) {
  return `translate(${cssNum(x)}px, ${cssNum(y)}px) rotate(${cssNum(deg)}deg)`;
}

/**
 * Samples { x, y, rotate, opacity } tracks every 10ms into WAAPI keyframes.
 * For one-shot stories (`holds = false`), pins the final 20ms to exact identity (or `endAngle` multiple of symmetry).
 */
export function sampleKeyframes(tracks, durationMs, { holds = false } = {}) {
  const fx = tracks.x ?? ZERO;
  const fy = tracks.y ?? ZERO;
  const fr = tracks.rotate ?? ZERO;
  const fo = tracks.opacity ?? null;
  const steps = Math.max(2, Math.round(durationMs / PHYSICS_STEP_MS));
  const frames = [];
  const holdFrom = holds ? durationMs + 1 : Math.max(0, durationMs - 20);

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * durationMs;
    const isTail = !holds && t >= holdFrom;
    const x = isTail ? fx(durationMs) : fx(t);
    const y = isTail ? fy(durationMs) : fy(t);
    const r = isTail ? fr(durationMs) : fr(t);
    const kf = {
      offset: i / steps,
      transform: transformStr(
        Math.abs(x) < 1e-3 ? 0 : x,
        Math.abs(y) < 1e-3 ? 0 : y,
        Math.abs(r) < 1e-3 ? 0 : r
      ),
    };
    if (fo) {
      kf.opacity = clamp01(isTail ? fo(durationMs) : fo(t));
    }
    frames.push(kf);
  }
  return frames;
}
