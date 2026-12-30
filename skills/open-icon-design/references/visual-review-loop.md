# Visual review loop

Every visual change goes through this loop, whether it's a new glyph, a redraw,
or a direction specimen. Numbers come from the audit script. Judgement comes
from rendered sheets that a reviewer other than the author has looked at.

```text
 audit ─► before sheets ─► critique ─► verify claims ─► fix ─► after sheets ─► confirm ─► audit ─► ship
   ▲                                                                       │
   └──────────────────────────── REVISE ◄──────────────────────────────────┘
```

| Flow | "Before" is… | Exit bar |
|---|---|---|
| **Redraw** an existing glyph | the current `svg/<name>.svg` | reviewer PASS; touched glyphs gain no new flags and their score doesn't rise |
| **New** glyph | your first draft | reviewer PASS; **zero** audit flags, or a waiver recorded per craft-foundations §1 |
| **Direction specimen** | your first draft in `site/directions/<family>/` | reviewer PASS against the direction's `references/checklist.md`; mechanics flags (gap, edge, markup, colour) at zero. Stroke and footprint follow the direction, so ignore `stroke` / `small` flags for those |

## 0. Setup (copy-paste)

```sh
cd open-icon-library                       # repository root
export PATH="$HOME/.nvm/versions/node/v24.23.0/bin:$PATH"   # or any Node ≥ 20 on PATH
REV=../icon-reviews                        # review output lives OUTSIDE the repo
BATCH=b1-hearts                            # one name per batch
GLYPHS="svg/heart.svg svg/bell.svg svg/search.svg svg/home.svg svg/message-circle.svg"
mkdir -p "$REV"
```

The sheet renderer needs Google Chrome or Chromium (`google-chrome --headless=new`)
on PATH. Keep every pair named `$BATCH-before*.png` / `$BATCH-after*.png` and
render both with **identical flags**, so they can be compared side by side or
with a slider. `GLYPHS` should include 2–3 **unchanged peers** (here `home`,
`message-circle`) as a family-coherence control. Use about 8 glyphs per
redraw batch and about 30 per survey.

## 1. Audit (numbers first)

```sh
node scripts/audit-icons.mjs --json "$REV/$BATCH-audit-before.json" --md "$REV/$BATCH-audit-before.md"
node -e 'const r=require(process.argv[1]);for(const n of process.argv.slice(2)){const g=r.glyphs.find(x=>x.name===n);console.log(n, g ? g.score+" "+g.flags.map(f=>f.msg).join("; ") : "(new glyph: no baseline)")}' \
  "$PWD/$REV/$BATCH-audit-before.json" heart bell search
```

To audit specimens, point the script at the folder:
`node scripts/audit-icons.mjs --md "$REV/$BATCH-audit.md" site/directions/instagram`.

## 2. Before sheets (DPR 1 and DPR 2)

```sh
node scripts/render-sheet.mjs --out "$REV/$BATCH-before.png"     --grid --dpr 2 --cols 2 --title "$BATCH before" $GLYPHS
node scripts/render-sheet.mjs --out "$REV/$BATCH-before-1x.png"  --grid --dpr 1 --cols 2 --title "$BATCH before 1x" $GLYPHS
```

- The DPR 2 sheet is for construction (the 24u keyline zoom: blue square = 2–22
  live area, blue circle = r10). The DPR 1 sheet is the **real 16 px test**.
  Judge it at 100 % zoom, without resampling.
- Specimens: replace `$GLYPHS` with `site/directions/<family>` (a folder renders
  every SVG in it).
- Cross-family comparisons: serve the repo root
  (`python3 -m http.server 8100 --bind 127.0.0.1`), open
  `http://127.0.0.1:8100/site/directions.html`, and capture it:
  `google-chrome --headless=new --no-sandbox --disable-gpu --virtual-time-budget=8000 --screenshot="$REV/$BATCH-directions.png" --window-size=1600,2400 http://127.0.0.1:8100/site/directions.html`.

## 3. Critique

Send the PNGs (and, when useful, the SVG sources) to a vision-capable reviewer
who did not draw the glyphs:

- Use an independent reviewer who did not draw the glyphs: a human designer or
  an independent vision-capable model/subagent (high-detail visual review mode).
  Give them the prompt template below.
- Send only public repository content and public reference screenshots.

Prompt template (fill in the angle brackets):

```text
Visual design review of a public MIT icon library. Attached: <batch>-before.png (DPR 2) and <batch>-before-1x.png (DPR 1).
One glyph per row at 16/20/24/32 px on light and dark, then a 24-unit keyline zoom
(blue square = 2..22 live area, blue circle = r10).
Target: <library glyph: 24u, 2u stroke, round caps/joins, currentColor, soft squircle corners (handle ≈0.66)
        | direction specimen: <family> — stroke/footprint per that direction>.
Checklist: <paste the direction's checklist.md items>.
1. Ranked worst-first, max 12: glyph -> concrete issue -> concrete fix in grid units.
2. Inconsistencies between related glyphs (radii, arrowheads, footprint, weight).
3. Verdict PASS / REVISE with scores 1–5: family resemblance, craft, 16 px legibility (judge on the DPR 1 sheet).
Only cite what you can see; mark guesses as unverified.
```

## 4. Verify every claim before acting

Reviewers misread images, especially exact coordinates and stroke widths.
For each finding:

1. Open the SVG and find the element. Check the claimed number (radius, extent,
   stroke). Treat the reviewer's coordinates as approximate.
2. Cross-check with the audit record: `minGap` / `minGapAt` for collisions,
   `strokeWidths` for weight claims, `geometrySize` / `padding` for footprint,
   `rectRadii` / `cornerRadii` / `cornerHandle` for corners.
3. Classify each one as **confirmed** (fix it), **partly** (fix the real part),
   or **rejected** (note why). Example of a rejection: "globe meridians leave
   the poles at 45°, not tangentially, so the wedge opens to 1u (craft
   foundations §6)".

Record the verdicts in `$REV/$BATCH-critique.md`.

## 5. Fix

Edit the target file (`catalog/<name>/icon.svg` or `site/directions/<family>/<concept>.svg`)
following [craft foundations](craft-foundations.md) and the direction skill.
For library glyphs, regenerate the derived assets and test:

```sh
node scripts/sync-assets.mjs                       # svg/, catalog, sprite, React geometry
node scripts/sync-assets.mjs --authored heart      # only when a Lucide glyph was redrawn from scratch
npm test
```

## 6. After sheets and confirmation

```sh
node scripts/render-sheet.mjs --out "$REV/$BATCH-after.png"    --grid --dpr 2 --cols 2 --title "$BATCH after" $GLYPHS
node scripts/render-sheet.mjs --out "$REV/$BATCH-after-1x.png" --grid --dpr 1 --cols 2 --title "$BATCH after 1x" $GLYPHS
node scripts/audit-icons.mjs --json "$REV/$BATCH-audit-after.json" --md "$REV/$BATCH-audit-after.md"
```

Send the before **and** after sheets to the reviewer: "Compare before/after.
For each glyph: fixed / not fixed / regressed. Verdict PASS or REVISE." Iterate
until PASS, then check the exit bar for your flow (table at the top). Also
check that the unchanged peers still read as the same family, and that
`npm test` is green.

## 7. Report

In the commit message or board post, list:

```text
b1-hearts: heart, bell, search (+ peers home, message-circle)
cleared flags: scale-wrapper ×1, tight-gap ×1   new flags: none
before: ../icon-reviews/b1-hearts-before.png (+ -1x)  after: ../icon-reviews/b1-hearts-after.png (+ -1x)
reviewer: PASS (family 5, craft 4, 16px 5); rejected claims: 1 (see b1-hearts-critique.md)
anatomy changes: bell 2 paths → 2 paths, order kept
```

Flag anatomy changes (element order or count) to the animation owner, because
stories (`catalog/<name>/story.mjs`) rig child elements.
