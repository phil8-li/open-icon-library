# Edits direction — states

## What the app does (observed)

- **Tab bar**: every tab glyph is solid in both states. Selected = near-black
  (light theme) / white (dark); unselected = mid grey. No outline ↔ fill swap.
- **Segmented chips** (Ideas): glyph stays the same outline; the selected
  chip gains a 2.5pt border around the chip.
- **Editor toolbar**: each tool glyph has one fixed form (outline with solid
  accents, or solid) plus a label; active tools are shown by the surrounding
  UI (panel opening, highlight), not by redrawing the glyph.
- **Transport**: play is solid; undo/redo use solid arrowheads at all times.

## Our state model

| State | Rendering | Notes |
| --- | --- | --- |
| default | outline set, 2.5u, solid accents (knobs, dots, sun, arrowheads, clips) | the base glyph files |
| hover / pressed | same glyph; host changes opacity or background | never thicken the stroke |
| selected (nav) | `-filled` variant, tint change only between selected/unselected | mirrors the app's solid-tab logic |
| selected (tool) | same glyph; selection shown by container chip/border | mirrors segmented chips |
| disabled | same glyph at 38–40% opacity | never dashed, thinned or redrawn |

### Building a `-filled` variant

1. Keep the outer silhouette identical to the outline glyph (fill the same
   path and keep the 2.5u stroke so the ink edge matches exactly).
2. Interior details become **knockouts** with `fill-rule="evenodd"`:
   - stroked host: grow each hole by 1.25u on every side (the stroke halo
     shrinks it back), e.g. home dash ink 7 × 2.5u → hole 9.5 × 5u, r 2.5;
   - fill-only host (exact ink geometry, `stroke="none"`): holes are drawn at
     their visible size (image sun r 2, mountain polygon with rounded
     vertices).
3. Knocked-out details keep ≥1.5u of solid around them so the glyph doesn't
   fragment at 16 px.
4. Separate parts (user head, bell clapper) stay separate with their 1.5u gap.
5. Keep knockouts **concentric** with the outline detail (camera lens and dot
   at (12, 13.6); image sun at (8.35, 7.85)) so the centre of mass doesn't
   shift when toggling. Camera-filled lens: hole r 4.75 on the stroked body →
   visible r 3.5, dot r 1.5, ring gap 2.0.

## Accessibility and platform rules

- Hit target ≥48 × 48 dp (Android) / 44 × 44 pt (iOS) / 24 × 24 CSS px (web),
  achieved with host padding; the glyph keeps its 24-grid size.
- RTL: transport and timeline glyphs (play, split, trim, layers, audio,
  effects) never mirror. Back/forward chevrons and undo/redo mirror. send and
  export keep their up-right "out" direction.
- Map `currentColor` to semantic tokens: icon-primary (default),
  icon-secondary (unselected nav), icon-selected, icon-on-media (over video,
  white), icon-disabled (38–40%).

6. Paired-state tolerances (checked by `scripts/gates.mjs`): outer ink
   bounds within 0.25u on every edge, knockout centres within 0.25u of the
   outline detail, negative spaces ≥2u, ≥1.5u solid around each knockout.

### play vs play-filled

`play-filled` is the transport/navigation control (player bar, tab bar,
preview button) — transport play is a solid object. `play` (outline) is the
content/category form (a "Reels" chip, a media-type label). Both share the
same ≈15.7 × 17.4u silhouette, so swapping never shifts layout.

Filled variants exist for: home, heart, message, bell, user, bookmark,
camera, image, play. Glyphs whose meaning is already a solid object (more,
split, trim, layers, effects) or a line (plus, close, search, pencil, audio,
send, settings, export) don't get one.

## Badges and dots

- Notification dot / count badge sits at the top-right of the host's
  silhouette, **outside** it, with a 1.5u gap carved from the host (cut the
  host path; never paint a background-coloured ring).
- Dot diameter ≈ 5u at 24 (r 2.5); count badges are pills 5u tall.
- Plus badges (add keyframe, add media) are 2.5u strokes, 5–6u arms, also
  separated by 1.5u.

## Active colour

The direction itself is colourless (`currentColor`). In product, Edits pairs
active nav with plain foreground tint; magenta/purple appear on timeline clips
and yellow on trim frames — UI colour, never part of the glyph.
