# Maintenance handoff

For the next maintainer. The rules are in [AGENTS.md](../AGENTS.md), the reasons in [ARCHITECTURE.md](ARCHITECTURE.md).

## State

- `package.json` gives the source version, `history.json` records open and closed releases, and the README install line names the exact commit a user receives.
- Nothing is on the npm registry and there is no release tag for 0.2.0. Users install a commit.
- The site deploys from `main` with `.github/workflows/pages.yml`. `.github/workflows/test.yml` runs the checks on Node.js 22, 24 and 26.

## Release

1. Raise `version` only in `package.json` before changing drawings. Run `npm install --package-lock-only` and `node tools/aeo-gen.mjs`. The generator copies that version into `tools/entity.json` and the site; the install pin describes a separate commit.
2. Make the changes. After each one, run the four generators (see [AGENTS.md](../AGENTS.md#commands)).
3. Write [CHANGELOG.md](../CHANGELOG.md). Update measured sizes from `npm pack --dry-run` and the tests. Edit generated copy in `tools/catalog-text.json`, not in the generated spans.
4. Run `npm run test:regression`, `npm run test:stress`, `node check.mjs --only static` and `node tools/aeo-audit.mjs`. The README test installs the actual pin even for a same-version change. If the old pin lacks new promises, isolate that failure and require the full suite to pass in step 6.
5. Close the record with `node scripts/build-history.mjs --release YYYY-MM-DD`. Use that date in `CHANGELOG.md` and as `updatedDate` in `tools/entity.json`. Regenerate and commit the release contents (`C_pin`).
6. Run `node tools/set-install-pin.mjs <40-character-sha-of-C_pin> YYYY-MM-DD`. With the commit present locally, rerun `npm run test:regression`. The README test must pass without skipping: it archives `C_pin`, installs offline in an empty app, and verifies the advertised version, counts, imports and examples. Commit the pin and regenerated pages alone, last.
7. Push `main`, and wait for both workflows. Then install from the address in the README in an empty project.

A commit cannot hold its own SHA, so the pin always names the commit before it. `commit` in the closed release stays `null` until a later commit writes the SHA there.

If a release is wrong, do not edit its record. Move the pin back to the last good commit, and fix forward with a new version.

## Known gaps

- No Safari, Firefox, phone, screen reader or Windows run. No Vue, Svelte or Angular app. See [COMPATIBILITY.md](COMPATIBILITY.md).
- The pinned address installs the whole repository, about 850 files, and not only the package. A release on the npm registry would solve it. See [Troubleshooting](TROUBLESHOOTING.md#the-installed-folder-is-larger-than-the-package).
- `./motion` is larger than its goal, and 1,000 stories at once have no time to spare in a frame. See [PERFORMANCE.md](PERFORMANCE.md).
- Nobody outside the project has judged the 20 new small drawings.
- `scripts/optics-exceptions.json` holds 17 written exceptions. Each one is a candidate for a better drawing.
- Nobody who speaks Chinese has judged the zh-CN pack. All its requests are invented.
- `test/fixtures/search/blind.tsv` was used to widen the words, so it guards against a loss but proves no new quality.
- The search boxes of the site still say "name, alias, or set", although they also understand a need such as "throw this away".

When you hand over a change, write down the commit, the system, the exact commands and what you did not test.
