# Visual Invariants for 16–32 px Icon Animation

| Invariant | Standard | Failure example |
| --- | --- | --- |
| **Review sizes** | Verify at `16`, `20`, `24`, and `32` CSS px (DPR 1 & 2) | Animation reads at 32 px but smears at 16 px |
| **Stroke weight** | Preserve native stroke weight in every frame | `scale(1.12)` or `scaleY(0.7)` fattening/thinning strokes |
| **Swept ink bounds** | Transformed stroke outer edges stay inside viewBox (unless explicitly clipped departing story) | Arrow tips crossing `y < 0` (`share`) or rays crossing `y = -1.3` (`lightbulb`) |
| **Feature clearance** | Prefer `>= 1 CSS px` gap between distinct moving strokes at key poses | Opposing arrows finishing `1.98` viewBox units apart with 2u stroke (`chat-collapse`) |
| **Flat transparent ink** | `currentColor` ink; gaps are cut into the path, or with a geometric `<mask>` / `<clipPath>` | Painting `fill: var(--surface-tonal)` over background strokes; a white line as a crease |
| **Mask coordinate space** | Attach moving masks to an untransformed wrapper around the masked group | Putting `mask="url(#...)"` directly on a translated `<g>` (`users`) |
| **Retract-draw continuity** | Unwrapped dash cycle `0 → -L → -(L+gap) → -(2L+gap)` | Jumping `-L → +L` and flashing full stroke through offset `0` |
| **Static rest fidelity** | Exact unmodified static SVG mounted at rest and restored on finish | Stale inline `stroke-dasharray` or residual non-zero transform |
| **No blank frames** | Some recognisable part of the glyph is on screen in every frame (`render-frames` minInk ≥ 50% unless the story is a deliberate re-strike) | Retract-draw tick vanishing at 80 ms; bars growing from 0 at hover start |
| **Full-ink states** | Fills are full `currentColor` (outline → solid state), never `fill-opacity` tints | Grey 0.2–0.46 translucent heart pulse or door leaf |
| **Meaning in every frame** | The peak pose alone still names the icon | `plus` rotating through 45° reads as × (close) |
| **Geometry-derived rigs** | Pivots, endpoints and boxes read from the glyph (`getBBox`, `getPointAtLength`) | Hard-coded old coordinates jumping at t=0 after a redraw |
| **Parts by shape** | A selector by tag, closed or open path, box or distance; throw when it does not match | `paths[0]` after a reorder: the wrong part moves, rest is exact and no metric flags it |
