---
name: "Open Icon Library"
theme: light
hero_archetype: "H9"
footer_archetype: "F4"
closing_device: "One lit icon at 24 px in the full sprite, crossed by a construction arc"
ground_temp: "neutral"
colors:
  light: "#63afff"
  light-2: "#63afff"
  light-at: "50% 60%"
  light-2-at: "50% 60%"
  paper: "#ffffff"
  paper-raised: "#f5f5f5"
  ink: "#0e1a20"
  ink-2: "rgba(14, 26, 32, 0.72)"
  ink-3: "rgba(14, 26, 32, 0.62)"
  rule: "rgba(12, 16, 20, 0.08)"
  rule-strong: "rgba(14, 26, 32, 0.14)"
  stage: "#050505"
  stage-section: "#080808"
  stage-raised: "#121212"
  on-stage: "#fafafa"
  on-stage-2: "rgba(255, 255, 255, 0.82)"
  on-stage-3: "rgba(255, 255, 255, 0.6)"
  stage-rule: "rgba(255, 255, 255, 0.1)"
  stage-rule-strong: "rgba(255, 255, 255, 0.2)"
  focus: "#1d4ed8"
  focus-on-stage: "#fafafa"
  vellum: "#fefeff"
  vellum-shade: "#dee8f9"
  vellum-edge: "#8ea5c5"
  ruling: "#5576a3"
  graphite: "#080a0e"
  key-top: "#1c2330"
  key-base: "#090c12"
  key-mark: "#c9d3e3"
  key-shadow: "rgba(0, 0, 0, 0.52)"
typography:
  font-sans: '"Instrument Sans", ui-sans-serif, system-ui, sans-serif'
  font-mono: '"Fragment Mono", ui-monospace, monospace'
  text-poster: "clamp(2.75rem, 5.5vw, 4.5rem)"
  text-section: "clamp(2rem, 4.5vw, 3.75rem)"
  text-value: "clamp(1.0625rem, 1.5vw, 1.375rem)"
  text-lead: "1.125rem"
  text-body: "1rem"
  text-meta: "0.875rem"
spacing:
  wrap: "1184px"
  gutter: "clamp(20px, 5vw, 64px)"
  section: "clamp(72px, 10vw, 152px)"
  nav-h: "56px"
rounded:
  radius-control: "10px"
  radius-code: "12px"
  radius-frame: "clamp(16px, 3vw, 32px)"
  radius-frame-super: "clamp(40px, 9vw, 128px)"
motion:
  ease-out: "cubic-bezier(0.16, 1, 0.3, 1)"
  ease-in-out: "cubic-bezier(0.65, 0, 0.35, 1)"
---

# Open Icon Library

## One drawing at two distances

The first frame shows how an icon is made. A white drafting tile faces forward between two walls of dark, curved keys. Each wall has three columns that grow toward the edge. A narrow highlight at the top and a cast shadow give the keys depth. Ice blue falls strongest next to the tile. The construction lines share the drawing’s 24-unit coordinate system. On phones the tile sits above one row of four buttons.

The last frame shows how the same drawing fits the set. It is now exactly 24 CSS pixels, the only lit symbol among 175. The long arc echoes the drafting lines. When the selection changes, two sprite references trade places so every drawing still appears once.

## Paper and ink

The two obsidian frames surround white paper with a fine, static grain. Text, actions and selection outlines use ink, not the stage light. One black preview keeps the actual-size drawings next to the enlarged view. The remaining sections show the install command and toolbar, the limits of the package and a compact source strip. The comparison article uses the same paper, type and utility links.

Instrument Sans at 75% width and weight 700 sets both poster lines. Its normal width sets body copy. Fragment Mono sets commands and size labels. The first root block in `site/styles/tokens.css` owns these values. The frontmatter mirrors its tokens except the embedded grain images. The animation and direction studies retain their earlier token names, themes and fonts.

## Interaction

Press a key to select its drawing; press it again to return to Compass. The needle follows the pointer. Search, the preview and the two copy actions use the same catalog. Tab enters the icon grid once; arrows move through results, and Enter chooses one. Motion stories load only on request. Reduced motion disables the entrance, tilt, needle movement, pinned cover and story playback. The initial drawing, catalog, examples and project links do not depend on script execution.
