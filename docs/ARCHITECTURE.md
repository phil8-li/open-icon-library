# Architecture

## Source of truth

Start in svg/, scripts/sync-assets.mjs, stroke.mjs, react.mjs.

The /stroke entry computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.

## Consumer boundary

The host owns labels, interaction targets, product aliases and theme styles. Preserve attribution for every licensed drawing.

## Composition

[Open Design System](https://github.com/phil8-li/open-design-system) — Use semantic size roles while preserving each source view box.

Treat the exported contract as the integration point. Keep optional adapters separate from the core. A breaking change needs a migration example and a way to read existing data.
