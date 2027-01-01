---
name: "Open Icon Library"
theme: light
hero_archetype: "H10"
footer_archetype: "F10"
closing_device: "All icons at 24 px, with the pinned specimen reversed in white above Actual size."
ground_temp: "neutral"
colors:
  stage: "#0a0a0a"
  stage-deep: "#000000"
  stage-raised: "#171717"
  on-stage: "#ffffff"
  on-stage-2: "rgba(255, 255, 255, 0.82)"
  on-stage-3: "rgba(255, 255, 255, 0.68)"
  stage-rule: "rgba(255, 255, 255, 0.18)"
  stage-rule-strong: "rgba(255, 255, 255, 0.36)"
  paper: "#ffffff"
  paper-soft: "#f4f4f5"
  ink: "#0a0a0a"
  ink-2: "#525252"
  ink-3: "#666666"
  rule: "rgba(0, 0, 0, 0.12)"
  rule-strong: "rgba(0, 0, 0, 0.24)"
  focus: "#0a0a0a"
  focus-on-stage: "#ffffff"
  paper-raised: "var(--paper-soft)"
  stage-section: "var(--stage)"
typography:
  font-sans: '"Instrument Sans", ui-sans-serif, system-ui, sans-serif'
  font-mono: '"Fragment Mono", ui-monospace, monospace'
  text-hero: "min(10vw, 17.5svh)"
  text-close: "min(20.4vw, 33svh)"
  text-section: "clamp(2.25rem, 4.4vw, 4rem)"
  text-value: "clamp(3rem, 7vw, 6.5rem)"
  text-lead: "1.0625rem"
  text-body: "1rem"
  text-meta: "0.875rem"
  text-poster: "var(--text-hero)"
spacing:
  w-thought: "800px"
  w-rows: "980px"
  w-proof: "1040px"
  w-wide: "1200px"
  wrap: "1184px"
  gutter: "clamp(20px, 2.5vw, 32px)"
  chapter: "clamp(48px, 5vw, 80px)"
  section: "var(--chapter)"
  thought-gap: "clamp(24px, 3vw, 40px)"
  nav-h: "max(56px, 3.5rem)"
rounded:
  radius-control: "999px"
  radius-code: "0"
  radius-stage: "0"
  radius-frame: "var(--radius-stage)"
motion:
  ease-out: "cubic-bezier(0.16, 1, 0.3, 1)"
  ease-in-out: "cubic-bezier(0.65, 0, 0.35, 1)"
  ease-press: "cubic-bezier(0.2, 0, 0, 1)"
---

# Open Icon Library

## A specimen wall

The same icon appears at three scales. Start with a whole wall of magnified strokes, inspect a single drawing against its construction grid, then see every icon at actual size. Only the two ends of the page and the current specimen use black. White on black has 19.8:1 contrast. Use hairlines between shared edges, never shadows, cards or gradients. Surfaces have square corners. Action buttons are pills.

**Type.** Set Instrument Sans at its normal width. Headlines use weight 600, tight tracking and close leading. Keep body text at a readable distance from the headline. Reserve Fragment Mono for code, pixel sizes and time.

**Icons.** In a row, every icon looks the same size, so their boxes differ. A circle is drawn larger than a square. [Optical size](docs/OPTICS.md#optical-size) has the rule.

## At the entrance

Under the fixed directory, the headline takes four columns and two rows of a seven-by-four wall. Give all remaining modules to real icons. The white module follows the pointer or keyboard focus. A single diagonal wave wakes the wall on idle unless the visitor saves data or reduces motion. Play all repeats it. Choosing a module pins it in the viewer and moves to the sheet.

Scroll makes the whole wall recede to 80% against a deeper black margin. The white sheet rises directly over it. Short interactive chapters sit between the wall and the catalog. They scroll with the paper, without pinning or capturing the scroll.

## On the sheet

Keep search, optical size and filters in reach. A slash moves focus to search. Arrow keys navigate the catalog as a single tab stop. After 50 ms on a drawing, play it in place and in the sticky viewer. Click or Enter pins it. Leaving the grid restores the pin after 200 ms. Shift-click copies the SVG. Play all animates only the visible rows.

The large specimen sits on a true unit grid. Its 24 and 16 px proofs share its timeline. Use each of the <!--fact:compactMasters-->23<!--/fact--> separate compact drawings at 16 px; never promise a different drawing where there is none. Copy the displayed optical master. The React action copies an import. Installation, examples, four measured facts and contribution links follow on paper. The optional runtime ships with the package; the stories belong to the site.

## At the exit

As the paper lifts away, light the columns from left to right. Fit the grid to the number of 24 px icons and center any shorter last row. Reverse the visitor’s choice in white and keep its name and copy action above the closing line. Keep licenses and related projects in disclosures, not separate chapters.

## Small screens and motion

On a phone, stack the title above twelve icons. Keep the four-column catalog in page flow and show a dismissible playback dock only after selection. Center the chosen icon in seven columns at the exit. Short phones use three rows instead of five.

Never capture wheel or touch scrolling. Keyboard focus brings covered controls back into view. Reduced motion removes pinning of the two curtains, waves, automatic playback and animated transitions. Selection, search, optical comparison, copy and links remain usable. When a sticky surface would obscure its own content, let it scroll normally.
