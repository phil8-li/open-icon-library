# Threads direction — states

Threads signals state with **three coordinated changes**, never one alone:

1. **Shape**: outline → solid (same outer contour), or regular → heavier.
2. **Colour**: inactive navigation glyphs use a grey token; active uses the ink
   token. (Our glyphs stay `currentColor`; the host sets the colour.)
3. **Weight** (navigation sets only): a whole nav bar may render in the 2.5u
   heavy weight; heavy has its own outline/filled pair.

Evidence: `BarcelonaNavigationHouseIcon` selects {Outline, Filled,
HeavyOutline, HeavyFilled}; `BarcelonaSideNavigationSearchItem` swaps the
search glyph and the `navigation-icon` → `primary-icon` token on the active
route (REA literal nodes); App Store tab bar shows a solid black home among
grey outlines. (observed — ledger F5, F12, F13)

## Outline ↔ filled pairs

| id | Outline | Active (`-filled`) | Rule |
|---|---|---|---|
| home | doorless pentagon, 2u | same pentagon filled + stroked | no door appears in either state |
| heart | 2u lobes | solid | liked colour (red) comes from host |
| bookmark | 2u ribbon | solid | notch and feet unchanged |
| user | head ring + open shoulder arc | head disc + closed mound | the only pair whose outline is *open* and fill is *closed* |
| search | 2u ring | **3u ring**, outer edge held | never a solid disc — a solid lens kills the counter at 16 px |

Construction rule for every pair: fill the outline's outer contour and keep
the 2u stroke on the filled shape so the silhouette's outer edge is identical
(no shrink, no growth when toggling).

## Glyphs without an active pair

- **Solid by default**: `play` (transport). Do not draw an outline play.
- **Action-only** (no persistent state): `send`, `plus`, `close`, `more`,
  `pencil`, `camera`, `image`, `settings`, `menu`, `insights`, `inbox`.
  Their active/pressed feedback is colour or host background (e.g. the iOS
  compose button sits on a light-grey rounded pill), not a glyph change.
- **bell**: no filled bell observed in Threads (activity uses the heart). If a
  product needs one, fill the dome and keep the clapper welded (derived).

## Repost / quote

- `repost` (default) → `reposted`: the same loop with a check inside (inferred
  — ledger F31). Keep the brackets; the check sits inside the 8.6u clear
  radius with ≥ 2u clearance from the arcs.
- `quote` is a separate action (bubble + quotation marks), not a state of
  repost.

## Badge

- Solid dot r 4 centred (21, 5) for 24-px glyphs; knock the glyph out with a
  concentric r 5 circle (SVG `<mask>` with `userSpaceOnUse`) so there is a 1u
  clear ring. Colour from host (red). Do not stroke the badge.
- At 16 px the dot is 2.7 px — still legible; do not shrink below r 3.5.
- Count badges (numbers) are host UI pills, not glyph geometry.

## Motion hints (for open-icon-animation)

- Fill toggles should morph fill-opacity inside the fixed contour (no scale on
  stroked shapes).
- Repost: rotate the arc pair 180° around (12,12) with `MOTION.pointer`, land
  on the L-brackets; reposted check draws in with continuous retract-and-draw.
- Send: translate east along y=12 (the crease is the rail), clip to the
  viewBox, bring a fresh copy in from the west.
