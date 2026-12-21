# Open Icon Library handoff

The /stroke entry computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.

## Start here

Read [requirements](REQUIREMENTS.md) and [architecture](ARCHITECTURE.md). Exercise `resolveIconStroke(size, strokeWidth, absolute, viewBoxWidth)` before changing the implementation.

An icon appears in a compact toolbar, a large menu and a static export. Its apparent stroke and alignment stay consistent.

## Next change

Test 12 and 24 unit grids, invalid sizes, compact variants and all legacy aliases. Check parity between sprite, React and individual SVG output.

See [the roadmap](ROADMAP.md) and [verification steps](TESTING.md). Record the commit, operating system, exact command and any unverified case when handing work to the next maintainer. Pass only public, reproducible examples between projects.

## Related library

[Open Design System](https://github.com/phil8-li/open-design-system) — Use semantic size roles while preserving each source view box.
