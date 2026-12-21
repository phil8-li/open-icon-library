# Product requirements

## User outcome

An icon appears in a compact toolbar, a large menu and a static export. Its apparent stroke and alignment stay consistent.

## Acceptance criteria

- **Compatibility** — Test 12 and 24 unit grids, invalid sizes, compact variants and all legacy aliases. Check parity between sprite, React and individual SVG output.
- **Interaction and failure** — Review at 12, 16, 20, 24 and 32 CSS pixels in both themes. Test RTL metadata, accessible labels and stable server rendering.
- **Independent use** — The host owns labels, interaction targets, product aliases and theme styles. Preserve attribution for every licensed drawing.
- **Distribution** — Verify a minimal example from the shipped artifact in a clean directory. Document inputs, outputs, errors and how callers recover.

## Quality target

Add a platform-neutral export inventory and compare bundles with one and fifty icons. Exclude assets with unresolved rights.
