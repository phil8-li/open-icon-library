# Open Icon Library handoff

The /stroke entry computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.

## Start here

Read [requirements](REQUIREMENTS.md) and [architecture](ARCHITECTURE.md). Exercise `resolveIconStroke(size, strokeWidth, absolute, viewBoxWidth)` before changing the implementation.

An icon appears in a compact toolbar, a large menu and a static export. Its apparent stroke and alignment stay consistent.

## Updating a glyph

Edit `svg/` for geometry and `icons.json` for aliases and RTL eligibility. Run `node scripts/sync-assets.mjs` to regenerate the sprite, drawings, React barrel, declarations and individual modules. Never edit generated modules by hand. A direct import such as `import Search from "@phil8-li/open-icon-library/icons/search"` reads only the selected glyph and shared renderer, without evaluating the barrel.

Run `node scripts/sync-assets.mjs --check` and `npm test`. The tests cover 12, 16, 20 and 24 unit grids, compact masters, aliases, RTL, accessible labels and the minified/gzipped bundle sizes. The renderer tests inspect React element trees in Node; verify actual server markup in the installed consumer as well.

See [the roadmap](ROADMAP.md) and [verification steps](TESTING.md). Record the commit, operating system, exact command and any unverified case when handing work to the next maintainer. Pass only public, reproducible examples between projects.

## Related library

[Open Design System](https://github.com/phil8-li/open-design-system) — Use semantic size roles while preserving each source view box.
