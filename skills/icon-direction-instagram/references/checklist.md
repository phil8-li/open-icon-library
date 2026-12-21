# Instagram direction — review checklist (pass / fail)

Run on every glyph before it ships. Any FAIL blocks; fix, re-render with identical flags, and
re-review.

## File & ink

- [ ] `viewBox="0 0 24 24"`; root `fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round"`.
- [ ] Only `currentColor`; no ids, masks, clipPaths, gradients, filters, `transform="scale(…)"`.
- [ ] Filename = concept id; active variant = `<id>-filled.svg`.
- [ ] Ink inside **1..23** on both axes (20× raster check). Full-size containers actually reach
      ink ≤ 1.5 / ≥ 22.5 (else they look small next to siblings).

## Stroke & construction

- [ ] Every stroke 2u; only `-filled` line-only glyphs use 3u.
- [ ] Round caps and joins everywhere; no hairlines (< 2u) and no butt ends.
- [ ] Container corner kind matches the archetype: squircle (media/creation) · circular r 3–4
      (objects) · sharp + round join (ribbon, grid, crosses). One kind per container.
- [ ] Diagonal handles/tails end within 1.5u of the bottom-right corner (search, comment).
- [ ] One interior detail at most; small details are solid dots (r 1.35–2.0), not rings.
- [ ] Clear gap between separate parts ≥ 1.5u (head/body, bell/clapper, dots, link hooks).

## Optics (look at the sheet, 16 px column, light and dark)

- [ ] Recognisable at 16 px without the label.
- [ ] Weight matches neighbours: outline coverage typically 0.15–0.36 (exceptions by nature:
      dot rows ≈ 0.04, grid ≈ 0.44); nothing reads visibly heavier (watch dense glyphs: grid,
      settings) or lighter (more, close, plus).
- [ ] Triangles/plays optically centred (centroid ≈ 12 ± 0.3), lenses offset up-left when a
      handle exists, hearts/circles overshoot squares by ~0.5u.
- [ ] Crisp at DPR 1: axis-aligned strokes land on whole or half units so 16/24 px edges are sharp.

## States

- [ ] Enclosed glyphs: `-filled` uses the identical body path; knockout gap ≥ 1.5u (target 2u).
- [ ] Line-only glyphs: `-filled` is the same geometry at 3u with ink extent within ±0.25u.
- [ ] Mixed glyphs keep the secondary part stroked.
- [ ] No badge, dot, ring or colour baked into the file.

## Family & originality

- [ ] Shown among Threads / Edits / ChatGPT sheets, a reviewer would sort it as Instagram
      (big occupancy, squircle media, solid-knockout actives, plane-for-DM, corner diagonals).
- [ ] Drawn from scratch from anatomy.md numbers; not a trace, copy or near-identical redraw of
      any reference glyph (compare against the reference board side by side).
- [ ] Not a logo or service mark (Instagram camera, Threads @, Edits, Meta, OpenAI); cameras
      have a hump and no corner dot.

## Process

- [ ] Sheet rendered with `--grid --dpr 2 --cols 2` and saved as a new version under
      `ref-corpus/reviews/dir-instagram/`.
- [ ] Visual critique received; each claim verified against the SVG; fixes applied; reviewer
      confirmation on the re-render.
- [ ] `npm test` green.
