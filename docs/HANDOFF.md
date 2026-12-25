# Maintenance handoff

For the next maintainer. The rules are in [AGENTS.md](../AGENTS.md), the reasons in [ARCHITECTURE.md](ARCHITECTURE.md).

## State

- `package.json` says 0.3.0, and its release is open in `history.json`. 0.2.0 and 0.1.0 are closed. The install pin still names a 0.2.0 commit.
- Nothing is on the npm registry and there is no release tag for 0.2.0. Users install a commit.
- The site deploys from `main` with `.github/workflows/pages.yml`. `.github/workflows/test.yml` runs the checks on Node.js 22, 24 and 26.

## Release

1. Raise `version` in `package.json`, run `npm install --package-lock-only`, and set `softwareVersion` in `tools/entity.json`. Do this before the first change of a drawing.
2. Make the changes. After each one, run the four generators (see [AGENTS.md](../AGENTS.md#commands)).
3. Write [CHANGELOG.md](../CHANGELOG.md). Update the numbers that moved: `npm pack --dry-run` gives the archive, and the tests print the sizes. They stand in `tools/entity.json`, `README.md`, `DESIGN.md` and `index.html`. In the limits of the README, remove the sentence that the address installs an older version.
4. Run `npm run test:regression`, `npm run test:stress`, `node check.mjs --only static` and `node tools/aeo-audit.mjs`.
5. Close the record: `node scripts/build-history.mjs --release YYYY-MM-DD`. Use the same date in `CHANGELOG.md` and as `updatedDate` in `tools/entity.json`. Commit.
6. Move the install pin to that commit: `node tools/set-install-pin.mjs <40-character-sha> YYYY-MM-DD`. Commit this alone, as the last commit. It changes `tools/entity.json`, `README.md` and the generated pages, and nothing else.
7. Push `main`, and wait for both workflows. Then install from the address in the README in an empty project.

A commit cannot hold its own SHA, so the pin always names the commit before it. `commit` in the closed release stays `null` until a later commit writes the SHA there.

If a release is wrong, do not edit its record. Move the pin back to the last good commit, and fix forward with a new version.

## Known gaps

- No Safari, Firefox, phone, screen reader or Windows run. No Vue, Svelte or Angular app. See [COMPATIBILITY.md](COMPATIBILITY.md).
- The pinned address installs the whole repository, about 850 files, and not only the package. A release on the npm registry would solve it. See [Troubleshooting](TROUBLESHOOTING.md#the-installed-folder-is-larger-than-the-package).
- `./motion` is larger than its goal, and 1,000 stories at once have no time to spare in a frame. See [PERFORMANCE.md](PERFORMANCE.md).
- Nobody outside the project has judged the 17 new small drawings.
- 18 drawings have a written exception in `scripts/optics-exceptions.json`. Each one is a candidate for a better drawing.
- Nobody who speaks Chinese has judged the zh-CN pack. All its requests are invented.
- `test/fixtures/search/blind.tsv` was used to widen the words, so it guards against a loss but proves no new quality.
- The search boxes of the site still say "name, alias, or set", although they also understand a need such as "throw this away".

When you hand over a change, write down the commit, the system, the exact commands and what you did not test.
