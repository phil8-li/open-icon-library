# Visual Invariants for 16–32 px Icon Animation

The failure examples are from earlier drafts of site stories. Unless a row says so, no shipped story still has them;
[motion-language.md §8](motion-language.md#8-known-deviations-in-the-current-set) lists what is left.

| Invariant | Standard | Failure example |
| --- | --- | --- |
| **Review sizes** | Verify at `16`, `20`, `24`, and `32` CSS px (DPR 1 & 2) | Animation reads at 32 px but smears at 16 px |
| **Stroke weight** | Preserve native stroke weight in every frame | `scale(1.12)` or `scaleY(0.7)` fattening/thinning strokes |
| **2u added marks** | An added mark has the glyph's stroke (2u at 24), full ink, 1u or more of white, and arrives by length, by radius or from under ink | 1.2u guides at half opacity (`icon-keyline`); 1.5–1.8u rays (`lightbulb`). At 16 px a 1.2u line is 0.8 px of grey |
| **Ink on ink** | A mark that crosses the glyph carries its own cut: 1.2u of white on each side, in a mask that moves with it | A 1.6u scan line over the squares of `qr-code`: line and code became one blot |
| **Visible act** | `peakDiff` 15% or more. Under that, let the housing answer as one rigid part, 0.4–0.6u per axis | The plus of `folder-plus` growing alone: 5.6% of the ink, no visible change at 16 px |
| **No jolt** | Speed 0 at the first key, peak at 100 ms or later, `maxJump` under 28% (flag at 35%) | Two outline planes crossing the frame at once: 57% in 10 ms (`paper-plane`) |
| **Swept ink bounds** | Transformed stroke outer edges stay inside viewBox (unless explicitly clipped departing story) | Arrow tips crossing `y < 0` (`share`) or rays crossing `y = -1.3` (`lightbulb`) |
| **Feature clearance** | Prefer `>= 1 CSS px` gap between distinct moving strokes at key poses | Opposing arrows finishing `1.98` viewBox units apart with 2u stroke (`chat-collapse`) |
| **Flat transparent ink** | `currentColor` ink; gaps are cut into the path, or with a geometric `<mask>` / `<clipPath>` | Painting `fill: var(--surface-tonal)` over background strokes; a white line as a crease |
| **Mask coordinate space** | Attach moving masks to an untransformed wrapper around the masked group (`users`). If the masked group must move, subtract its translation from the mask shape (`paper-plane`) | Putting `mask="url(#...)"` on a translated `<g>` and forgetting that the mask moves with it |
| **Retract-draw continuity** | Unwrapped dash cycle `0 → -L → -(L+gap) → -(2L+gap)` | Jumping `-L → +L` and flashing full stroke through offset `0` |
| **Static rest fidelity** | Exact unmodified static SVG mounted at rest and restored on finish | Stale inline `stroke-dasharray` or residual non-zero transform |
| **No blank frames** | Some recognisable part of the glyph is on screen in every frame (`render-frames` `minInk` ≥ 50%; `eye` at 29% is the one accepted exception, a closed lid) | Retract-draw tick vanishing at 80 ms; bars growing from 0 at hover start |
| **Full-ink states** | Fills are full `currentColor` (outline → solid state), never `fill-opacity` tints | Grey 0.2–0.46 translucent heart pulse or door leaf. Still shipped: `wifi-off` dims its arcs to 26% |
| **Meaning in every frame** | The peak pose alone still names the icon | `plus` rotating through 45° reads as × (close) |
| **Geometry-derived rigs** | Pivots, endpoints and boxes read from the glyph (`getBBox`, `getPointAtLength`) | Hard-coded old coordinates jumping at t=0 after a redraw |
| **Parts by shape** | A selector by tag, closed or open path, box or distance; throw when it does not match | `paths[0]` after a reorder: the wrong part moves, rest is exact and no metric flags it |
