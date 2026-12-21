---
name: icon-direction-chatgpt
description: Draw, refine, and review interface glyphs in the ChatGPT-inspired direction of @phil8-li/open-icon-library — light, quiet, precise outline icons for assistant, chat, composer, voice, and productivity surfaces (new chat, sidebar, copy, regenerate, share, send, voice). Use when a specimen or themed set must read as part of an OpenAI ChatGPT-style app, when checking a glyph against this family's measured stroke/footprint/corner rules, or when deciding its outline ↔ filled and accent-disc states. Not for shipped svg/ glyphs (those follow the Instagram direction) and never for OpenAI/ChatGPT logos.
license: MIT
---

# Icon direction: ChatGPT-inspired

## Character in one paragraph

Quiet instruments, not illustrations. A thin, even **1.6u** line (ChatGPT's
own "light" proportion) with full round terminals traces soft, generously
sized forms that sit in a **19.6u live area** — large enough to read, with a
calm 2.2u margin. Containers are softly rounded (fixed radius tiers, ≈ 22 % of the
side), circles are preferred over polygons, diagonals are drawn smaller so
they weigh the same as orthogonals, and nothing is decorative: one metaphor,
one or two parts, no inner detail that would not survive 16 px. Emphasis
comes from **solid shapes, not heavier lines**: an active state becomes a
solid silhouette with its interior details knocked out, and the one primary
action on a surface (send, voice) becomes a solid disc with a knocked-out
symbol. Metaphors are compound and literal in the SF-Symbols manner —
square-and-pencil for a new chat, square-on-square for copy, arrow-out-of-tray
for share.

## When to use

- Specimens in `site/directions/chatgpt/` and any explicitly requested
  ChatGPT-style themed set (assistant, chat, composer, developer and
  productivity UIs).
- Reviewing whether a glyph belongs to this family (run
  [references/checklist.md](references/checklist.md)).
- **Not** for `svg/` library glyphs: those follow `icon-direction-instagram`
  under the house invariants (2u stroke). Confirm with maintainers before shipping
  this direction into `svg/`.
- **Never** for the OpenAI "blossom"/knot logo, the ChatGPT app icon or any
  other brand mark (`excluded.json` keeps service identities out).

Read first:
- [Measured principles with evidence](references/principles.md)
- [Construction recipes by category](references/anatomy.md)
- [States: outline ↔ filled, accent disc, badge, slash](references/states.md)
- [Pass/fail checklist](references/checklist.md)
- Core craft and review loop: `skills/open-icon-design/` (grid, gaps,
  provenance, render → critique → fix).

## Non-negotiables

1. `viewBox="0 0 24 24"`; root `fill="none" stroke="currentColor"
   stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`;
   `currentColor` is the only paint. No transforms, masks, `style`, ids.
2. **Stroke 1.6u, everywhere.** This direction is locked to 1.6u. A 2.0u
   "mobile-regular" weight (principles §2) would be a *separate profile*
   with its own re-validated keylines and gaps. It is not part of this
   skill: never mix it in and never use weight as a state.
3. **Live area 2.2–21.8** (ink), and the per-class **footprint table** below
   (ink, long axis). Only *diagonal-only* marks shrink to ~14.5u.
4. **Round terminals and joins only.** No flat, angled or tapered ends.
5. **Soft containers**: the radius **tiers are authoritative**. The tier is
   chosen by the container's *shorter centre-line side*: tier M for [12, 16)
   uses r 2.8–3.2; tier L for [16, 18.2] uses r 3.4–3.6. Documented
   exception: the camera body (18 × 13.2) uses L so it matches the image
   frame. One tier per element, and **stacked or nested boxes of equal size
   share one radius** (copy: both squares r 2.8). The resulting outer-radius
   ratio lands near 22 % on full frames and 25–30 % on M boxes; that ratio
   is a consequence, not a target.
6. **Fill only for state**, as a solid silhouette of the same skeleton with
   interior details kept as knock-outs. Knock-outs are specified as **final
   visible widths**: ≥ 1.6u everywhere, ≥ 1.8u for meaning-carrying cuts.
   No filled variant for tools with no on/off state (search, settings,
   camera, image, plus, close, more).
7. **Original geometry.** Recreate proportions from the measurements, never
   from reference paths; no near-identical redraws.

## Construction recipe

1. **Pick the keyline.** Circle r 9.0 (centre-line) · landscape rect
   18 × 16 (x 3–21, y 4–20) · square 16–18 · portrait 15 × 17. Everything
   centred on (12, 12) unless the form is directional (play, pencil) — then
   centre the *mass*, not the bbox.
2. **Block the primary form** at full live area with 1.6u stroke. Count
   *semantic* parts, not SVG subpaths: ≤ 3 per glyph. A repeated
   motif counts as one part: the five voice bars are one waveform, and the
   three ellipsis dots are one mark.
3. **Soften** using the fillet table (one table; anatomy.md uses the same
   numbers):

   | Where | Centre-line r |
   |---|---|
   | Container L / M | 3.4–3.6 / 2.8–3.2 |
   | House base / eaves / apex | 2.8 / 2.2 / 1.7 |
   | Play-triangle corners and tip | 1.6–1.7 (measured reference ≈ 1.67; 2.0+ reads pillowy and small) |
   | Joints (camera hump, gear teeth, pencil cone) | 0.6–1.6 |
   | Points (pencil nib, speech foot) | 0.5–0.7 |

4. **Compensate** to the footprint table (ink, long axis, measured from the
   reference and checked on our sheet):

   | Class | Keyline (ink, long axis unless w × h) | Tolerance |
   |---|---|---|
   | Hero, orthogonal or round | home, heart, message, bell, user, settings, camera, image, copy, new-chat: 18.4–19.6 | band |
   | Disc | send-filled, voice-filled: Ø 19.6 at (12, 12) | ± 0.1 |
   | Arrow / tray | share 17.6 × 19; send arrow 17–19 | ± 0.3 |
   | Directional triangle | play 14.7 × 16.2, bbox centre (12.75, 12) | ± 0.3 |
   | Lens + handle | search 16.2 × 16.2 | ± 0.3 |
   | Diagonal tool | pencil 16.7 × 16.7 | ± 0.3 |
   | Circular arrows | regenerate 15.4 × 16.8 | ± 0.3 |
   | Orthogonal mark | plus 17.6 ± 0.2; sidebar 17.6 wide (upper line) / 11.6 (lower), 6u line pitch, shared left edge | ± 0.2 |
   | **Diagonal-only** | close 14.6 ± 0.2 | ± 0.2 |

   The hero row is a band. Every other row is a per-glyph keyline with the
   stated tolerance.

   Push circular forms ~0.4u beyond square ones. Shift play and chevrons
   toward their point so the optical centre sits on 12. Measure that with
   the rendered alpha centroid: start from the bbox offset above, and send
   the glyph to optical review if the centroid sits > 0.4u from (12, 12).
5. **Open the counters** using the gap classes:

   | Class | Clear (visible) gap | Examples |
   |---|---|---|
   | Deliberate touch | 0 | magnifier handle on the lens; copy's back-square ends landing on the front square; outline bell clapper on the base line |
   | Separation | ≥ 1.4u | head ↔ shoulders, sun ↔ frame, lens ↔ camera frame, stem ↔ tray floor, any unrelated contours (e.g. new-chat pencil ↔ frame) |
   | Knock-out (filled / disc) | ≥ 1.6u | disc slots and slot pitch; ≥ 2u from slots/symbol to the disc edge |
   | Meaning-carrying cut | ≥ 1.8u | eraser cut, filled bell clapper, hub ↔ gear valleys, badge and slash clearance |
   | Open-frame exit | ≥ 2u from the frame's loose ends | new-chat pencil vs frame |

   Never leave a 0.1–0.6u sliver. Measure the **shortest boundary distance**
   `d` between the two centre-lines or edges, not a coordinate difference:
   stroke ↔ stroke visible = `d − 1.6`; stroke ↔ unstroked fill = `d − 0.8`;
   fill ↔ fill = `d`. A stroked filled shape (fill + 1.6u stroke) shrinks
   its own openings by 1.6u, so a 1.8u visible knock-out needs a 3.4u
   centre-line opening. Otherwise draw that part as an unstroked
   compound path.

   Minimum counters: hollow sun clear interior ≥ 2u (centre-line r ≥ 1.8);
   camera lens counter ≥ 4u; gear hub hole ≥ 4u.
6. **Draw the state partner now** (see [states](references/states.md)) so both
   share one skeleton.
7. **Render, critique, fix** (review protocol below).

Category recipes with numbers: [references/anatomy.md](references/anatomy.md).

## States

| State | Rule |
|---|---|
| Default | 1.6u outline |
| Active / selected (nav, like, saved, playing, editing) | `-filled`: solid silhouette (fill + the same 1.6u stroke so the silhouette matches the outline footprint), interior details knocked out, visible ≥ 1.6u (≥ 1.8u for meaning-carrying cuts) |
| Primary action (send, voice-mode) | solid disc Ø 19.6 at (12, 12) with the symbol knocked out (even-odd, no stroke). The symbol has its own keyline and stays ≥ 2u from the disc edge. **Exempt from the same-silhouette rule.** Idle/disabled = the same disc at reduced opacity in the UI; the outline exists only for our library's needs |
| Badge | solid dot Ø 4.4–5 at top-right, outline cut back with ≥ 1.8u clearance; colour comes from the UI, glyph stays `currentColor` |
| Off | add a 45° slash with ≥ 1.8u clearance cut into the base glyph |

Details: [references/states.md](references/states.md).

## Do / Don't

| Do | Don't |
|---|---|
| Keep one thin 1.6u line and let size + softness carry presence | Thicken to 2u "so it reads" — that is the Instagram/house voice |
| Use compound literal metaphors (square-and-pencil, square-on-square, arrow-out-of-tray) | Use paper planes, speech balloons with three dots, or other decorative metaphors |
| Round every terminal; fillet polygon corners per the fillet table (play 1.6–1.7, house apex 1.7, house base 2.8) | Leave sharp polygon vertices or flat-cut ends; apply one blanket fillet to every polygon |
| Draw close 14.6 ± 0.2 and plus 17.6 ± 0.2 | Draw X and plus to the same box |
| Make send/voice a solid disc when they are *the* action | Fill ordinary tools (search, settings) |
| Keep inner detail to one element (lens ring, door arch, sun disc) | Add hatching, multiple windows, gear teeth > 6, tiny counters |
| Leave the button chip (circle/pill "glass") to the UI | Bake button backgrounds into the glyph, except the accent disc states |

## Review protocol (render → visual review → fix)

Any Node ≥ 20 and any headless-Chrome renderer giving equivalent output
will do. The repo's renderer:

```sh
node scripts/render-sheet.mjs --out <reviews>/specimen-vN.png --grid --dpr 2 --cols 2 \
  --title "ChatGPT mobile app direction vN" site/directions/chatgpt
node scripts/render-sheet.mjs --out <reviews>/specimen-vN-dpr1.png --grid --dpr 1 --cols 2 \
  --title "ChatGPT mobile app direction vN (DPR 1)" site/directions/chatgpt
```

0. **Geometry first, deterministically.** Before any visual sign-off,
   measure ink bbox, footprint keyline, gaps (shortest boundary distance,
   formulas above), counters and disc clearances from the SVG source. These
   are pass/fail and need no reviewer.
1. Render **both DPR 2 and DPR 1** with the same flags every iteration
   (light and dark are on every sheet). DPR 1 at 16 px is the hardest case:
   the stroke is 1.07 px, an ordinary 1.4u gap is 0.93 px, and a 1.8u cut
   is 1.2 px. Keep the sheets under `ref-corpus/reviews/dir-chatgpt/`.
2. **Give the reviewer the artwork**: the sheets, the reference board
   (public screenshots and sprite renders, ref-corpus only) and the SVG
   paths, with this checklist pasted in. A review of the skill text alone
   cannot certify glyphs. Use an independent vision-capable reviewer or design
   reviewer. Ask for a ranked critique: per glyph, issue → fix in grid
   units.
2b. **Originality overlay.** Normalise each specimen and its nearest
   reference symbol to a 24u box. Measure ink IoU and contour agreement
   (the share of our boundary within 0.2u of the reference boundary).
   Flag distinctive compounds (home, message, new-chat, copy, sidebar,
   regenerate, voice) above 0.5 contour agreement for manual review.
   Redraw any that read as near-identical, and log accepted exceptions in
   the ledger. Generic primitives (circle, plus, X, dots, plain rounded rect)
   converge by construction and are not evidence of tracing.
   Harness: `ref-corpus/chatgpt/tools/overlay.html`.
3. **Verify every claim against the SVG** before acting. The reviewer can
   misread renders and invent parts (round 1 described a "mic capsule" in
   voice-filled and an "~18u" close that measures 14.6u). Measure the ink
   bbox and gaps, compare them with the footprint, fillet and gap tables, and
   reject fixes that contradict a measurement or a non-negotiable. Log every
   rejection with its numbers in `ref-corpus/chatgpt/ledger.md`.
4. **Act only on concrete, measurable claims.** A finding must name a glyph and
   something checkable (a coordinate, size, gap or radius). If a critique is
   empty or summary-only ("review completed, findings recorded"), find where
   the findings were recorded (e.g. `ref-corpus/reviews/scorecard.md`).
   Verify each item against the source, log the result, and make no
   speculative edits. Optional polish items already satisfied are logged as
   such, not redone.
5. Fix, re-render with identical flags, and ask for confirmation.
   Re-render whenever geometry, render configuration or comparison assets
   change, or when a numbered review sheet is requested. Stop when the
   checklist passes and the 16 px row reads without labels on light and
   dark at DPR 1 and 2.
6. Sorting test: mixed with Instagram / Threads / Edits sheets, this set
   should be picked out as the thin, quiet, soft one with disc primaries.
