# Edits direction — review checklist

Mark each item pass/fail on the latest sheet (`--grid --dpr 2 --cols 2`).
Any fail blocks.

## File hygiene

- [ ] `viewBox="0 0 24 24"`, root `fill="none" stroke="currentColor"
      stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"`.
- [ ] Only `currentColor` paint; no hex colours, gradients, masks, filters,
      transforms, ids.
- [ ] Filename = concept id (`home.svg`, `home-filled.svg`, extras:
      `split trim layers audio effects export`).
- [ ] Geometry is original (drawn from measurements, not traced); no logo.

## Measured gates (run first)

- [ ] `node skills/icon-direction-edits/scripts/gates.mjs` exits 0: part
      counts and expected counter counts match the declared tables (`trim` 3
      counters, `camera-filled` / `home-filled` / `message-filled` /
      `image-filled` ≥ 1 knockout), gaps between independent parts ≥1.5u,
      critical baseline apertures ≥2u (`trim` grips ≥2.25 × 6u,
      `camera-filled` annular clearance ≥2u, `home-filled` / `message-filled`
      dash thickness ≥2u), ink inside 2..22, bloom stress (0.25u per edge)
      keeps every part and counter, paired-state bounds ≤0.25u, coverage within
      ±30% of the comparison-group median.
- [ ] New glyph? Add its expected part count and comparison group to the
      script before judging it.

## Grid and weight

- [ ] Stroke **2.5u exclusively** on every stroked part (filled sparkle
      geometry uses solid paths with r 0.6–0.8u tips, never thinner strokes).
- [ ] Ink inside 2..22; long axis ≈19.5u (± 1u) unless the glyph is narrow/tall.
- [ ] Weight judged **within comparison groups** (linear, silhouette,
      framed, line-tool, solid-tool, dots, filled-mass, filled-figure), using
      representative anchors inside each group rather than one universal
      benchmark. Place each group's 16 px row side by side and squint; the
      gate's ±30% is a floor, not a target.
- [ ] Containers: outer ink radius 0.25–0.30 × shorter outer ink dimension.
- [ ] Silhouette starts from its keyline envelope (SKILL construction table);
      plus ≈16.5u arms, play ≈15.7 × 17.4u.

## Edits character

- [ ] Shared concepts show ≥1 Edits trait; **editor-specific glyphs** (split,
      trim, layers, audio, effects, export) show **≥2** traits beyond the
      2.5u stroke (solid accent, solid arrowhead, squircle container,
      knockout gap/slit, timeline vocabulary).
- [ ] Compound arrows: 6 × 7.5u solid head, r 1, shaft 2.5u penetrating
      1–1.25u past the head base.
- [ ] Layers is a monotonic cascade (not aligned bars, not a pyramid);
      effects is a tilted spiky burst (not a 4-point sparkle, not a hexagram).
- [ ] Camera keeps a centred raised housing; no top-right dot composition.
- [ ] Arrowheads (other than back/forward chevrons) are solid rounded
      triangles.
- [ ] ≥1.5u only between **independent** parts (separately perceived
      objects); structural unions (shaft+head, ridge+wall, rails+handles)
      fuse fully with no hairline notch; counters ≥2u.
- [ ] Nested marks (play inside export, dot inside lens) ≤5u and ≥1.5u from
      every wall; nothing nested within a 16 px dark-mode bloom of its host.
- [ ] Next to the Instagram direction sheet, the glyph reads heavier and more
      "tool" — not merely Instagram at 2.5u.

## 16 px legibility (light and dark)

- [ ] Native render `--sizes 16 --dpr 1` inspected on light and dark (not
      only the DPR 2 sheet); the gate's bloom stress passes.

- [ ] Silhouette recognisable without zoom.
- [ ] No closed-up counters (camera lens, home dash, bell clapper, trim grip).
- [ ] Dots in dotted lines stay distinct.
- [ ] Filled variants keep their knockouts visible.

## States

- [ ] `-filled` shares the outer silhouette with its outline sibling.
- [ ] Knockouts use evenodd and keep ≥1.5u solid around them.
- [ ] Badges sit outside the host silhouette with a 1.5u gap.
- [ ] Filled knockouts are concentric with the outline detail (same centre for
      lens / sun / dash); lens knockout visible r 3.5 + dot r 1.5.

## Accessibility

- [ ] Host hit target ≥48 dp / 44 pt / 24 CSS px (glyph not scaled).
- [ ] Transport and timeline glyphs marked non-mirroring for RTL; only
      reading-order arrows (back/forward, undo/redo) mirror.
- [ ] Disabled = 38–40% opacity, geometry unchanged.
- [ ] Colour comes from semantic tokens via `currentColor`; accessible name
      present.

## Process

- [ ] Sheet rendered with the standard flags and saved under
      `ref-corpus/reviews/dir-edits/specimen-vN.png`.
- [ ] Visual critique received, each claim checked against the SVG (recompute
      quoted sizes from path data; check the fix doesn't undo an earlier
      accepted fix), fixes applied, rejected claims logged with evidence,
      re-render confirmed by the visual reviewer.
- [ ] No external reviewer? Gates + this checklist on the native 16 px rows
      are the minimum review; note "self-reviewed" in the ledger.
- [ ] `npm test` green.
