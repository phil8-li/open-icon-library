# States — outline ↔ filled, accent disc, badge, slash

The family emphasises with **mass, not weight**: the line never gets thicker
for a state change. Findings behind these rules are in
[principles.md §6](principles.md#6-fill-vs-outline).

## 1. Which concepts get a filled partner

| Gets `-filled` (state-bearing) | Outline only (tools, no on/off) |
|---|---|
| home (current tab), heart (liked), message (current tab / unread thread), bell (notifications on / tab), user (current tab), bookmark (saved), play (playing/primary), pencil (editing) | search, settings, camera, image, plus, close, more, sidebar, new-chat, copy, regenerate, share |
| send and voice: **accent-disc** partners (§3) | |

Do not invent filled versions for tools. (The reference library has no filled
gear, magnifier, camera, photo, plus, close or ellipsis.)

## 2. Building a filled partner

1. Start from the outline path; add `fill="currentColor"` and keep the 1.6u
   stroke so the silhouette's ink footprint is identical to the outline's
   (toggle in place without a size jump).
2. Keep interior landmarks as **knock-outs**, not as inner strokes:
   - home: the arched door stays a notch open at the base (visible width ≥
     4u).
   - bell: the clapper detaches into an unstroked solid half-disc ≥ 1.8u
     below the base (ours: base ink 17.7, clapper top 19.5).
   - user: solid head, solid torso closed by a straight base; head–torso gap
     ≥ 2u.
   - pencil: body and eraser cap become two solid shapes separated by a
     ≥ 1.8u clear diagonal cut where the outline had its ferrule line.
   - message, heart, bookmark, play: plain solid silhouettes (no interior
     detail exists).
3. Knock-outs are specified as **visible** widths: ≥ 1.6u everywhere, ≥ 1.8u
   for meaning-carrying cuts. A stroked filled shape shrinks its own
   openings by 1.6u (centre-line opening = visible + 1.6). Unstroked parts
   lose 0.8u per stroked neighbour: stroke↔fill visible = `d − 0.8`.
4. Check both states at 16 px side by side: same optical centre, same ink
   bbox (our measured pairs match to 0.0u). Accent-disc pairs (§3) are
   exempt from the same-bbox rule.

## 3. Accent disc (primary composer actions)

Used **only** for the single primary action of a surface:

| Glyph | Outline (`send`, `voice`) | Disc (`send-filled`, `voice-filled`) |
|---|---|---|
| send | up-arrow inside a 1.6u circle r 9 | solid disc Ø 19.6, up-arrow knocked out as a closed 2u-stroke outline (even-odd) |
| voice | five asymmetric vertical bars, no container | solid disc Ø 19.6 with five 1.6u slots knocked out (even-odd) |

- Discs carry **no stroke** (`stroke="none"`): a stroke would shrink the
  knock-outs. Disc Ø 19.6 at (12, 12). The symbol has its own keyline;
  every knock-out contour stays ≥ 2u from the disc edge (send arrow: 3.8u;
  voice slots: ≥ 2.4u). Voice slots are 1.6 wide on a 3.2 pitch at
  x 5.6 / 8.8 / 12 / 15.2 / 18.4.
- **Usage**: the disc versions are *composer buttons* (the glyph *is* the
  button). The outline `voice` is the standalone glyph for menus, lists and
  settings where the bars sit inside someone else's chip. `send` (outline
  circle) exists for our library's needs; in the product the idle/disabled
  send is the same disc at reduced opacity, which the UI should do with
  opacity rather than swapping glyphs.
- The disc colour (black, or accent blue for voice) comes from the UI via
  `currentColor`; the knock-out shows the surface behind.
- In-call "end/close" is the close glyph knocked out of the same disc — draw
  it the same way if a themed set needs it.

## 4. Badges

- A solid dot Ø 4.4–5 centred near (19, 5) (top-right), drawn as a separate
  `<circle fill="currentColor" stroke="none">`.
- Cut the host outline back so ≥ 1.8u of clear space rings the dot (1.2 px
  at 16 px). Never overlap the dot on the stroke.
- Badge colour is a UI concern (accent); in the SVG it stays `currentColor`.
  If a two-tone badge is required, ship the dot as a separate glyph layer
  rather than hard-coding a colour.
- Optical centre: centre the **host** glyph, not host + badge (the reference
  registry records exactly this offset for badge glyphs).

## 5. Off / slashed

- A 45° slash from top-left to bottom-right across the full ink box, same
  1.6u stroke, round caps.
- Cut the base glyph back ≥ 1.8u on both sides of the slash (draw the base as
  separate path segments; no masks).
- Examples in the family: microphone-off, speaker-off, bookmark-off,
  globe-off, eye-off.

## 6. Selected / pressed chips

- Pressed / hover / selected-in-list states are UI chips (circle or pill
  "glass" backgrounds, ≈ 36–44 pt in the mobile app) behind an unchanged
  glyph. Never bake the chip into the SVG.

## 7. Weight (locked)

This direction is locked to 1.6u. The mobile app's heavier chrome (2.0u
regular, principles §2) would be a **separate profile**. It needs its own
re-validated keylines, gaps and counters, its own sheets and its own
checklist pass. It is not a switch inside this skill, and weight is never a
state.
