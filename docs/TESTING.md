# Verification

Run from the repository root with Node 24. Use a virtual environment for Python. Apple builds require Xcode and XcodeGen. See [setup instructions](../README.md) for additional prerequisites.

```sh
npm ci
node scripts/sync-assets.mjs --check
npm test
```

## Acceptance scenario

An icon appears in a compact toolbar, a large menu and a static export. Its apparent stroke and alignment stay consistent.

Test 12 and 24 unit grids, invalid sizes, compact variants and all legacy aliases. Check parity between sprite, React and individual SVG output.

## Distribution check

Run `npm pack --dry-run`, inspect the file list, then install the actual archive outside this checkout. Check `resolveIconStroke(size, strokeWidth, absolute, viewBoxWidth)` through the public export. Verify the example without parent dependencies. Record skips separately from successful checks. For repositories with tracked dist output compare a fresh build to the checked-in files.
