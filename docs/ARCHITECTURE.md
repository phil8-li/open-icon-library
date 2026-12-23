# Architecture

## Source of truth

Start in `svg/`, `svg/compact/`, `icons.json`, `history.json`, `sprite.mjs`, `stroke.mjs`, `create-icon.mjs`, `motion.mjs`, `bin/open-icons.mjs`, `scripts/sync-assets.mjs`, `scripts/build-history.mjs`, and `scripts/build-inventory.mjs`.

- `/stroke` computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.
- `/sprite` (`createSprite(icons, names, options)`) builds subset SVG sprites purely from catalog data in Node or a browser, sharing one symbol builder (`spriteSymbol`) and hidden root (`SPRITE_ROOT`) with `scripts/sync-assets.mjs`.
- `open-icons` (`bin/open-icons.mjs`) dispatches subcommands (`sprite`, `find`) without pulling CLI code into runtime entries.
- `/icons/<name>` provides per-glyph ESM + TypeScript modules backed by `create-icon.mjs` (`createSimpleIcon` for standard glyphs; `createIcon` for compact/RTL/custom-stroke glyphs) so single-icon consumers never parse unrelated drawings.
- `/react` re-exports all 208 named symbols (175 canonical components + 33 legacy aliases) from `./icons/*` with `"sideEffects": false`.
- `/inventory.json` exposes a platform-neutral consistency manifest (SVG, sprite, React, viewBox, paint/stroke, center metrics, RTL, provenance, and alias map).
- `/history.json` records per-release SHA-256 drawing digests (`drawingDigest`, ignoring empty identity `<g>` wrappers) and deprecation/removal state so asset sync and release checks depend on source files only, never on `git` or prior outputs.
- `/motion` provides an optional, zero-dependency, static-by-default on-demand animation controller with `prefers-reduced-motion`, offscreen `IntersectionObserver` + `visibilitychange` pausing, and full cleanup, decoupled from static icon imports.

## Consumer boundary

The host owns labels, interaction targets, product aliases, and theme styles. Preserve attribution for every licensed drawing. See [ACCESSIBILITY.md](ACCESSIBILITY.md), [API.md](API.md), and [ALIASES.md](ALIASES.md).

## Composition

[Open Design System](https://github.com/phil8-li/open-design-system) — Use semantic size roles while preserving each source view box.

Treat the exported contract as the integration point. Keep optional adapters separate from the core. A breaking change needs a migration example in [MIGRATION.md](MIGRATION.md) and a way to read existing data.
