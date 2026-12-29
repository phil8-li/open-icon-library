# Originality and provenance

The library is MIT-licensed original work, plus Lucide/Feather drawings kept
under their ISC/MIT notices (`LICENSE-lucide.txt`). Every new or redrawn glyph
must be ours. Reference families are for learning **principles**, not shapes.

## What you may take from a reference

| Allowed (record and cite) | Not allowed (never commit) |
|---|---|
| Measurements: stroke ≈ 2u at 24, container corner ≈ 5.5u, ink extent 22u | Path data, `d` strings, polygon points, or anything traced from a screenshot |
| Proportions and ratios: "lens width ≈ 0.4 × height", "badge r = 0.18 × canvas" | Near-identical redraws: same construction, same proportions, same metaphor details |
| State logic: "active = solid fill, inner marks knocked out" | Brand and logo marks: Instagram camera logo, Threads "@" mark, Edits logo, OpenAI/ChatGPT knot, Meta infinity, or anything resembling them |
| Metaphor choices: "send = paper plane, tilted 15°" | Proprietary icon fonts, sprites, or bundles copied into the repo |
| Category recipes: "arrows use 45° heads with 4u legs" | Embedding reference screenshots or extracted SVGs in skills or `site/` |

## How to draw something original

1. **Close the reference.** Write the glyph brief (see SKILL.md §1) and the
   measured principles you want, in words and numbers.
2. **Start from our grid and our parts**: keylines, signature corner, radius
   tiers, and existing glyphs in the same category. Our `home`, `aperture`,
   `folder`, and `bell` are better starting points than any reference.
3. **Draw without the reference visible.** Build from primitives (rect, circle,
   lines, our fillets) with coordinates on the 0.5u grid.
4. **Compare afterwards.** Place your glyph next to the reference at 64 px.
   If a reviewer could mistake one for the other, or the paths overlap along
   most of their length, change the construction. Use a different metaphor
   detail, different proportions, or a different corner tier.
5. **Record it**: in the commit message, name the principles you used and
   where you observed them.

Similarity check. Treat a match as a **review trigger**, not an automatic
verdict:

1. **Register** both glyphs on the same 24u grid at 96 px: scale the reference
   so its live area matches 2–22, and overlay it at 50 % opacity.
2. **Ignore shared landmarks.** Keyline circles and squares, the canvas centre,
   and 45°/90° axes coincide in any two grid-based icons.
3. **Measure the rest.** Trace both outlines and sample them every 0.5u. If more
   than 60 % of our outline lies within 0.5u of the reference outline
   (excluding the landmarks), or if a reviewer shown both, unlabeled, says
   "same drawing", the glyph is **too close**.
4. **When triggered,** redraw with at least two independent construction
   decisions changed (proportions, corner tier, metaphor detail, terminal
   treatment, stroke breaks). Record those decisions in the commit message.

Common metaphors (house, magnifier, heart, bell, paper plane) are shared
vocabulary. You may use the idea. The specific drawing must be your own.

## Recording evidence

Research material lives **outside** the repo (for example
`../ref-corpus/<family>/`: bundles, extracted SVGs, screenshots,
measurement JSON). It is never committed. In skills, cite like this:

```md
- Container corner ≈ 5.5u on a 24 canvas (**observed**: 12 outline glyphs in a public
  web bundle of instagram.com, measured with a bbox script; ref-corpus/instagram/measure.json).
- Active state fills the silhouette and knocks out inner marks (**observed** in App Store
  screenshots, ref-corpus/instagram/screens/…).
- Therefore our filled variants keep the outline's outer contour (**inferred**).
```

Label every claim:

- **observed**: you saw or measured it directly (cite the file or URL).
- **derived**: computed from observations (a median, a ratio).
- **inferred**: a design reading or hypothesis. Say so.

## Catalog and licence bookkeeping

- New glyph: `source: "authored"` in `catalog/<name>/icon.json`. It needs no upstream block.
- A Lucide glyph you redraw from scratch on our grid becomes authored
  (`node scripts/sync-assets.mjs --authored <name>` drops the upstream hash and
  updates coverage). A Lucide glyph that's only *adjusted* (nudged, rescaled,
  partly kept) stays `lucide` and keeps its notice.
- Service identities stay listed in `excluded.json`. Never add a glyph that
  depicts a third-party brand.
- Never paste internal or confidential material into the repo, the skills,
  or reviewer prompts. Everything here is public.
