---
name: "Open Icon Library"
theme: light
hero_archetype: "H10"
footer_archetype: "F10"
closing_device: "A construction arc wider than the screen with the chosen icon at 24 px beside its name at the tangent, above a single closing action"
ground_temp: "neutral"
colors:
  light: "#bcd9ff"
  paper: "#ffffff"
  paper-soft: "#f5f5f5"
  ink: "#0e1a20"
  ink-2: "rgba(14, 26, 32, 0.72)"
  ink-3: "rgba(14, 26, 32, 0.66)"
  rule: "rgba(14, 26, 32, 0.08)"
  rule-strong: "rgba(14, 26, 32, 0.14)"
  stage: "#080808"
  stage-raised: "#161616"
  on-stage: "#fafafa"
  on-stage-2: "rgba(255, 255, 255, 0.76)"
  on-stage-3: "rgba(255, 255, 255, 0.6)"
  stage-rule: "rgba(255, 255, 255, 0.1)"
  stage-rule-strong: "rgba(255, 255, 255, 0.24)"
  focus: "#1d4ed8"
  focus-on-stage: "#fafafa"
  draft-surface: "#0e131a"
  draft-edge: "#dcebff"
  draft-shadow: "rgba(0, 0, 0, 0.56)"
  ruling: "#8bb5e6"
  ruling-paper: "rgba(14, 26, 32, 0.24)"
  paper-raised: "var(--paper-soft)"
  stage-section: "var(--stage)"
  wrap: "1184px"
  section: "var(--chapter)"
typography:
  font-sans: '"Instrument Sans", ui-sans-serif, system-ui, sans-serif'
  font-mono: '"Fragment Mono", ui-monospace, monospace'
  text-hero: "clamp(2.5rem, 5.6vw, 5.25rem)"
  text-close: "clamp(2.75rem, 8vw, 8rem)"
  text-section: "clamp(2rem, 4.5vw, 3.75rem)"
  text-value: "clamp(1.75rem, 3.2vw, 2.75rem)"
  text-lead: "1.125rem"
  text-body: "1rem"
  text-meta: "0.875rem"
  text-poster: "var(--text-hero)"
spacing:
  w-thought: "800px"
  w-rows: "980px"
  w-proof: "1040px"
  w-wide: "1200px"
  gutter: "clamp(20px, 5vw, 64px)"
  chapter: "clamp(80px, 10vw, 144px)"
  thought-gap: "clamp(32px, 4vw, 56px)"
  nav-h: "max(56px, 3.5rem)"
rounded:
  radius-control: "10px"
  radius-code: "12px"
  radius-stage: "clamp(14px, 1.8vw, 24px)"
  radius-frame: "var(--radius-stage)"
motion:
  ease-out: "cubic-bezier(0.16, 1, 0.3, 1)"
  ease-in-out: "cubic-bezier(0.65, 0, 0.35, 1)"
---

# Open Icon Library

## Six beats, one drawing instrument

Every middle chapter carries one centered thought over one wider proof. Obsidian bookends surround alternating white (`#ffffff`) and soft (`#f5f5f5`) paper grounds so each beat shifts cleanly without cards, sidebars, or nested dark demo wells.

The **hero** (`H10`) shows the real `compass` SVG strokes drawn at monumental scale over obsidian (`#080808`). A single shaft of cool north-window light (`#bcd9ff`) grazes the beveled top edge of a wide drafting surface that crosses the viewport. No card, tile, keyboard wall, or decorative measurement frames the drawing. Pressing **Show the grid** reveals the true 24-unit coordinate grid behind the strokes while the strokes stay still. Beside the giant drawing, the same `compass` stands at 24 CSS px next to its size label, making the scale shift readable in a glance. The ground light stays anchored while only the inner hero composition scales gently down as white paper rises over it.

The **scroll story** (`#story`) is the only pinned chapter. Three static states — **At 24px**, **On its grid**, and **In a real button** — lock the 24 px `compass` to the exact same center pixel so each clip-path wipe reads as an inspection of one drawing rather than a slide change. When motion is reduced, JavaScript is off, or the screen is too short to fit the whole beat, all three states stack normally in reading order.

The **live demo** (`#demo`) sits on soft paper with fine static grain. An offline search field (`#icon-search`) filters all 175 icons by name or meaning. One white-paper specimen frame sits first, paired with **Play motion**, **Copy SVG**, and **Copy React import** actions and a 16 px compact preview shown only for the 19 icons that ship one. All matching icons follow directly below as an unboxed specimen sheet.

The **start** chapter (`#start`) uses twin side-by-side routes on white paper: **In React** (pinned install and the `Toolbar` example) and **In HTML, Vue or Svelte** (the same pinned install, the `#icon-search` button markup, and the subset sprite command). The **facts** chapter (`#compatibility`) closes the paper section on soft ground with four hairline-divided facts (value before label), a source note, one plain-language limit sentence, and the MIT contribution row.

The **footer** (`F10`) rests behind `<main>` so the page lifts off it. The hero's geometry returns at an even wider distance: a single construction arc far wider than the screen, catching the same cool light (`#bcd9ff`) only as the light travels subtly by 40 px on reveal. Where the arc touches its horizontal tangent, the chosen icon sits at 24 CSS px beside its name, held well above **Use it at actual size.** and **Copy [icon] SVG** so it reads as an actual-size proof rather than a button icon. One row of project links, upward-opening disclosures for related projects and third-party notices, and **Back to top** finish the page.

## Paper, ink, and tokens

Instrument Sans (normal width, weight 400–700) sets display lines, headings, and body copy. Fragment Mono sets commands, grid labels, icon names, and metadata with ligatures disabled so double hyphens in CLI flags never merge.

The first `:root` block in `site/styles/tokens.css` owns the landing-page and comparison-page tokens, including legacy v3 aliases preserved for companion styling. The frontmatter above mirrors those tokens except the embedded grain data URIs. A second `:root` block in the same file holds the raw palette values referenced by the companion animation and direction studies (`site/animated.html`, `site/directions.html`, `site/confusions.html`, and `site/sticker-sheet.html`) so they keep their original typography and light/dark theme without leaving stray hex colors outside `:root`.

## Interaction and resilience

Interactive controls that depend on JavaScript start `disabled` in HTML and enable when their code or catalog data is ready. The icon sheet uses a single roving `tabindex="0"` tab stop with arrow-key navigation across rows and columns. Motion stories load lazily on demand and respect `prefers-reduced-motion: reduce`. Keyboard focus entering a covered hero or footer jumps straight to keep the focused control uncovered. With JavaScript disabled, all chapters, all three story states, the 175 static sprite-backed icon entries, copyable setup blocks, and every project link remain visible and readable.
