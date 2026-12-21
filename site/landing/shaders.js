// Original pure-MIT GLSL ES 1.00 fragment shaders for Open Icon Library.
// Copyright (c) 2026 Haoyang (Phil) Li. MIT License.
//
// Hero: Precision optical aperture & drafting-grid diagonal refraction ribs.
// Footer: Radial cobalt spotlight lattice with concentric keyline rings.

export const HERO_FRAG = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_bg;
uniform float u_intensity;
uniform float u_isDark;
uniform float u_mode;
uniform float u_angle;
uniform float u_pitch;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec2 res = max(u_resolution, vec2(1.0));
  float aspect = res.x / res.y;
  vec2 uv = v_uv;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 ptr = (u_pointer - 0.5) * vec2(aspect, 1.0);

  // Subtle optical lens refraction around the pointer.
  vec2 dPtr = p - ptr;
  float distPtr = length(dPtr);
  float lens = exp(-distPtr * distPtr * 4.2);
  vec2 pRef = p - dPtr * (0.045 * lens);

  // Diagonal architectural refraction flutes scaled by responsive pitch.
  vec2 rp = rot2(u_angle) * pRef;
  float phase = rp.x * u_pitch + sin(rp.y * 1.4 - u_time * 0.14) * 0.18 + u_time * 0.035;
  float cell = fract(phase);
  float bevel = smoothstep(0.0, 0.22, cell) * (1.0 - smoothstep(0.22, 0.96, cell));
  float ridge = pow(max(0.0, 1.0 - abs(cell - 0.14) * 7.2), 2.4);
  float trough = smoothstep(0.04, 0.0, cell) * 0.45;

  // Gentle vertical + radial illumination envelope keeping headline region crisp.
  vec2 apex = vec2(ptr.x * 0.28, 0.26 + ptr.y * 0.12);
  float cone = exp(-dot((p - apex) * vec2(1.05, 0.9), (p - apex) * vec2(1.05, 0.9)) * 2.1);
  float sideSweep = exp(-abs(p.x) * 0.55);
  float lum = (0.34 + 0.66 * cone) * (0.72 + 0.28 * sideSweep);

  // Subtle 24-unit drafting lattice hairlines & optical aperture arcs.
  float gridScale = clamp(u_pitch * 1.65, 8.0, 26.0);
  vec2 gp = p * gridScale;
  vec2 gf = abs(fract(gp - 0.5) - 0.5);
  float px = 1.15 / min(res.x, res.y) * gridScale;
  float gridLine = 1.0 - smoothstep(0.0, px * 1.35, min(gf.x, gf.y));
  vec2 gc = vec2(p.x, p.y + 0.10);
  float rad = length(gc);
  float ringA = 1.0 - smoothstep(0.0, 0.0026, abs(rad - 0.34));
  float ringB = 1.0 - smoothstep(0.0, 0.0022, abs(rad - 0.56));
  float rings = (ringA * 0.65 + ringB * 0.4) * (0.55 + 0.45 * sin(atan(gc.y, gc.x) * 6.0 + u_time * 0.08));

  // Fine anti-banding dither.
  float grain = (hash21(gl_FragCoord.xy + fract(u_time) * 17.0) - 0.5) * 0.018;

  // Keep slight central clarity pad directly behind the display headline.
  float headPad = 1.0 - 0.28 * exp(-dot((uv - vec2(0.5, 0.72)) * vec2(2.6, 5.2), (uv - vec2(0.5, 0.72)) * vec2(2.6, 5.2)));

  float ribMix = (bevel * 0.62 + ridge * 0.55 + trough * 0.25) * lum * headPad;
  float detail = (gridLine * 0.18 + rings * 0.42) * (0.35 + 0.65 * cone) * (0.65 + 0.35 * lens);

  vec3 col;
  if (u_isDark > 0.5) {
    vec3 tint = mix(u_colorA, u_colorB, clamp(ridge * 0.75 + lens * 0.35 + 0.18, 0.0, 1.0));
    float amt = clamp((ribMix * 0.92 + detail * 0.52) * u_intensity * (1.0 + 0.28 * lens), 0.0, 0.62);
    col = mix(u_bg, tint, amt) + grain;
  } else {
    vec3 wash = mix(u_colorA, u_colorB, clamp(ridge * 0.6 + 0.25, 0.0, 1.0));
    float amt = clamp((ribMix * 0.85 + detail * 0.48) * u_intensity * (1.0 + 0.22 * lens), 0.0, 0.26);
    col = mix(u_bg, wash, amt) + grain * 0.55;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const FOOTER_FRAG = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_bg;
uniform float u_intensity;
uniform float u_isDark;
uniform float u_mode;
uniform float u_angle;
uniform float u_pitch;

float hash21(vec2 p) {
  p = fract(p * vec2(269.5, 183.3));
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec2 res = max(u_resolution, vec2(1.0));
  float aspect = res.x / res.y;
  vec2 uv = v_uv;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  // Clamp pointer spotlight vertically toward the monumental glyph stage so bottom links stay legible.
  vec2 ptrClamped = vec2(clamp(u_pointer.x, 0.16, 0.84), clamp(u_pointer.y, 0.30, 0.82));
  vec2 ptr = (ptrClamped - 0.5) * vec2(aspect, 1.0);

  // Matching diagonal refraction flutes for strong hero-footer family continuity.
  vec2 rp = rot2(u_angle) * p;
  float phase = rp.x * u_pitch - u_time * 0.025 + sin(rp.y * 1.1 + u_time * 0.11) * 0.12;
  float cell = fract(phase);
  float bevel = smoothstep(0.0, 0.24, cell) * (1.0 - smoothstep(0.24, 0.96, cell));
  float ridge = pow(max(0.0, 1.0 - abs(cell - 0.15) * 6.8), 2.3);

  // Dual spotlight: anchored stage radiance + soft pointer-following beam.
  vec2 stageCenter = vec2(0.0, 0.04);
  float dStage = length((p - stageCenter) * vec2(0.95, 1.05));
  float dPtr = length((p - ptr) * vec2(1.05, 1.0));
  float spotStage = exp(-dStage * dStage * 2.5);
  float spotPtr = exp(-dPtr * dPtr * 5.0);
  float spot = clamp(spotStage * 0.78 + spotPtr * 0.58, 0.0, 1.25);

  // Concentric radial aperture rings & subtle drafting lattice dots inside spotlight.
  float r1 = 1.0 - smoothstep(0.0, 0.0028, abs(length(p - stageCenter) - 0.24));
  float r2 = 1.0 - smoothstep(0.0, 0.0024, abs(length(p - stageCenter) - 0.38));
  float r3 = 1.0 - smoothstep(0.0, 0.0020, abs(length(p - stageCenter) - 0.54));
  float rings = (r1 + r2 * 0.75 + r3 * 0.45) * (0.28 + 0.72 * spot);

  float dotScale = clamp(u_pitch * 2.1, 10.0, 30.0);
  vec2 df = fract(p * dotScale) - 0.5;
  float dots = (1.0 - smoothstep(0.04, 0.095, length(df))) * spot * 0.45;

  // Soft left/right horizontal edge taper for balanced framing.
  float edgeX = smoothstep(0.0, 0.16, uv.x) * smoothstep(1.0, 0.84, uv.x);
  float energy = (bevel * 0.68 + ridge * 0.65) * (0.18 + 0.82 * spot) * edgeX;
  float grain = (hash21(gl_FragCoord.xy + fract(u_time) * 23.0) - 0.5) * 0.022;

  vec3 col;
  if (u_isDark > 0.5) {
    vec3 beam = mix(u_colorA, u_colorB, clamp(ridge * 0.7 + spotPtr * 0.45 + 0.1, 0.0, 1.0));
    float amt = clamp((energy * 1.15 + spotStage * 0.26 + rings * 0.42 + dots * 0.3) * u_intensity, 0.0, 0.78);
    col = mix(u_bg, beam, amt) + grain;
  } else {
    vec3 beam = mix(u_colorA, u_colorB, clamp(ridge * 0.65 + spotPtr * 0.35 + 0.2, 0.0, 1.0));
    float amt = clamp((energy * 0.92 + spotStage * 0.22 + rings * 0.38 + dots * 0.25) * u_intensity, 0.0, 0.38);
    col = mix(u_bg, beam, amt) + grain * 0.55;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
