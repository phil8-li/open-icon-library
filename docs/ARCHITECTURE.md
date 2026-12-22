# Architecture

## Source of truth

Start in `svg/`, `icons.json`, `scripts/sync-assets.mjs`, `scripts/build-inventory.mjs`, `stroke.mjs`, `create-icon.mjs`, and `motion.mjs`.

- `/stroke` computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.
- `/icons/<name>` provides per-glyph ESM + TypeScript modules backed by `create-icon.mjs` (`createSimpleIcon` for standard glyphs; `createIcon` for compact/RTL/custom-stroke glyphs) so single-icon consumers never parse unrelated drawings.
- `/react` re-exports all 208 named symbols (175 canonical components + 33 legacy aliases) from `./icons/*` with `"sideEffects": false`.
- `/inventory.json` exposes a platform-neutral 3-entry consistency manifest (SVG, sprite, React, viewBox, paint/stroke, optical center, RTL, provenance, and alias map).
- `/motion` provides an optional, zero-dependency, static-by-default on-demand animation controller with `prefers-reduced-motion`, offscreen `IntersectionObserver` + `visibilitychange` pausing, and full cleanup, decoupled from static icon imports.

## Consumer boundary

The host owns labels, interaction targets, product aliases and theme styles. Preserve attribution for every licensed drawing. See [ACCESSIBILITY.md](ACCESSIBILITY.md) and [ALIASES.md](ALIASES.md).

## Composition

[Open Design System](https://github.com/phil8-li/open-design-system) — Use semantic size roles while preserving each source view box.

Treat the exported contract as the integration point. Keep optional adapters separate from the core. A breaking change needs a migration example and a way to read existing data.
