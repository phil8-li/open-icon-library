# Direction router

The library has one house voice (see [library-audit.md](library-audit.md)) and
four **design directions**. Each direction is its own skill with the same
shape:

```text
skills/icon-direction-<family>/
  SKILL.md                 Character · When to use · Non-negotiables · Construction recipe ·
                           States · Do / Don't · Review protocol
  references/principles.md measured findings with evidence labels (observed / derived / inferred)
  references/anatomy.md    construction recipes by category (containers, arrows, people, media, …)
  references/states.md     outline ↔ filled / active / selected / badge logic
  references/checklist.md  pass/fail review checklist
site/directions/<family>/<concept>.svg   original specimen glyphs (24u, currentColor)
```

| Family | Skill | Role |
|---|---|---|
| Instagram-inspired | [`skills/icon-direction-instagram/`](../../icon-direction-instagram/SKILL.md) | **Primary and default.** The library's voice going forward |
| Threads-inspired | [`skills/icon-direction-threads/`](../../icon-direction-threads/SKILL.md) | Secondary |
| Edits-inspired | [`skills/icon-direction-edits/`](../../icon-direction-edits/SKILL.md) | Secondary (creator and video tooling) |
| ChatGPT-inspired | [`skills/icon-direction-chatgpt/`](../../icon-direction-chatgpt/SKILL.md) | Additional (assistant and productivity surfaces) |

"Inspired" means we learn the family's principles and draw our own glyphs.
Never copy its paths and never draw its logos. See
[originality-and-provenance.md](originality-and-provenance.md).

## 1. Which direction?

```text
Is the glyph going into svg/ (the shipped library)?
 ├─ yes → Instagram direction by default, constrained by the house invariants
 │        (24u, 2u stroke, round caps/joins, live area 2–22, currentColor).
 │        Exception: a themed set explicitly approved by the maintainers or user.
 └─ no, it's a specimen or an approved themed set
      ├─ social feed / conversation / profile UI, sparse and airy ........ Threads
      ├─ video and creator tools: timeline, clips, captions, effects ...... Edits
      ├─ assistant / chat / productivity / developer tools, light and quiet .. ChatGPT
      └─ anything else / unsure .................................................. Instagram
```

Confirm with the maintainers (or the user) before you ship a non-Instagram direction
into `svg/`. Secondary directions live in `site/directions/<family>/` unless
someone explicitly asks for a themed set.

## 2. What tells the families apart

These axes keep the families distinct. The direction skills hold the
authoritative measurements. The orientation values below are **derived** from
the out-of-repo research corpus (`ref-corpus/<family>/`) and are approximate.

| Axis | Instagram (primary) | Threads | Edits | ChatGPT |
|---|---|---|---|---|
| Stroke at 24u | **2.0u** regular (3.0u active for line-only glyphs) | **2.0u** regular (2.5u heavy nav option), airy open counters | **2.5u** heavy creator-tool stroke exclusively | **1.6u** light, restrained stroke |
| Footprint | ink to 1..23 (centerline 2..22) | full-bleed ink 1..23 on closed shapes, max 3 interior strokes | ink 2..22, chunky solid accents & 1.5u knockouts | compact ≈ 18–19.6u ink, generous margin |
| Corner & silhouette cues | squircle media containers, arched door home, corner-running diagonals, paper plane for DM | doorless home, sideways plane, open-shoulder user, curved repost, continuous squircle frames | 25–30% outer radii, solid rounded arrowheads, solid knobs/clips/transport play, timeline vocabulary | hollow image sun, lower-left speech foot, 5-bar voice, asymmetric 2-line sidebar |
| State logic | outline ↔ solid fill with knockouts (3u stroke on line glyphs) | outline ↔ filled for nav and like | nav stays solid and toggles by tint; `-filled` uses evenodd knockouts | mostly outline; primary actions (send, voice) switch to solid Ø19.6u accent discs |

When a specimen could belong to two columns, push it toward the axis that
defines its family. Make ChatGPT lighter and quieter, Edits heavier and more
compact, Threads more open, and Instagram fuller with a solid active state.

## 3. Keep the families distinct

- **One skeleton, four voices is wrong.** Don't draw one glyph and re-stroke
  it four ways. Each family chooses its own metaphor details, proportions and
  corner tier. Run the sorting test: a reviewer shown four unlabeled sheets
  should sort them correctly.
- **Don't let the house invariants leak** into specimens of another family
  (e.g. 2u stroke in ChatGPT, generous 1.5u padding in Edits). The invariants
  bind `svg/`, not `site/directions/`.
- **Don't blend into generic.** If a specimen could pass as Lucide, it has
  lost its family. Reapply that family's distinctive move (its corner tier,
  terminal shape, fill logic).
- **Same concept ids across families** (`home search heart message send plus
  bell user settings bookmark camera play image pencil more close`, plus
  `-filled` variants where the family uses filled active states). Instagram
  also covers its 12 baseline concepts (`reels explore share comment grid tag
  location lock trash download refresh link`), which don't count toward the
  extras. Each family may add up to six extras of its own (`-filled` variants
  don't count either).
- **Compare side by side** on [`site/directions.html`](../../../site/directions.html):
  every family at 16/24/32 px on light and dark, next to our current library
  glyph. A family is done when its row is recognisable at 16 px without the
  label.

## 4. Applying Instagram to existing library glyphs

The refinement path for `svg/`:

1. Read `skills/icon-direction-instagram/SKILL.md` and its checklist.
2. Keep the house invariants (24u, 2u, round, live area, currentColor) and the
   glyph's name, aliases, viewBox and element order. Animation stories depend
   on the order.
3. Adopt the direction's **character**: its container corner tier, how it fills
   active states, its metaphor choices, its footprint. Where the direction's
   footprint (≈ 22u ink) and the house's (18–20u centre-line, ≈ 1.5u padding)
   differ, use the direction's value for hero navigation glyphs (home, search,
   heart, message, bell, user, plus) and the house value for in-line utility
   glyphs. Then check that the two still read as one family next to each other.
4. Run the [visual review loop](visual-review-loop.md) with the Instagram
   checklist pasted into the reviewer prompt, plus unchanged peers as controls.
