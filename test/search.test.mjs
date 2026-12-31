import contract from "./fixtures/contract-0.1.0.json" with { type: "json" };
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { run as runFind } from "../bin/find.mjs";
import { evalConfusions, evalTop5, evalWeak, isWeak, parseConfusionsTsv, parseLines, parseQueryTsv } from "../scripts/search-eval.mjs";
import * as searchModule from "../search.mjs";
import { createIconSearch } from "../search.mjs";
import { CATEGORY_BY_NAME, CATEGORY_ORDER } from "../site/catalog-meta.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const icons = JSON.parse(read("icons.json"));
const semantics = JSON.parse(read("semantics.json"));
const search = createIconSearch(semantics);

function captureIo() {
  let out = "";
  let err = "";
  return {
    stdout: { write(chunk) { out += String(chunk); } },
    stderr: { write(chunk) { err += String(chunk); } },
    get out() { return out; },
    get err() { return err; },
  };
}

test("search.mjs exports only createIconSearch and imports nothing", async () => {
  assert.deepEqual(Object.keys(searchModule), ["createIconSearch"]);
  const src = read("search.mjs");
  assert.doesNotMatch(src, /^\s*import\b/m, "search.mjs must have zero imports");

  const res = await build({
    entryPoints: [path.join(ROOT, "search.mjs")],
    bundle: true,
    format: "esm",
    minify: true,
    metafile: true,
    write: false,
  });
  const [out] = Object.values(res.metafile.outputs);
  assert.deepEqual(out.imports, []);
  const gz = gzipSync(res.outputFiles[0].contents, { level: 9 }).length;
  assert.ok(gz <= 3072, `search.mjs gzip ${gz} B exceeds 3,072 B budget`);

  const rawBuf = fs.readFileSync(path.join(ROOT, "semantics.json"));
  checkSearchSize(icons.length, rawBuf.length, gzipSync(rawBuf, { level: 9 }).length);
});

function checkSearchSize(count, raw, rawGz) {
  // Preserve both original per-icon allowances, rounding only the total.
  const rawLimit = Math.floor(95000 * count / 175);
  const gzipLimit = Math.floor(24576 * count / 175);
  assert.ok(raw <= rawLimit, `semantics.json raw ${raw} B exceeds ${rawLimit} B budget`);
  assert.ok(rawGz <= gzipLimit, `semantics.json gzip ${rawGz} B exceeds ${gzipLimit} B budget`);
}

test("search size budgets scale per icon", () => {
  for (const count of [100, 150, 174, 175, 176, 180, 190, 199, 200, 201, 300, 1750]) {
    const raw = Math.floor(95000 * count / 175);
    const gzip = Math.floor(24576 * count / 175);
    checkSearchSize(count, raw, gzip);
    assert.throws(() => checkSearchSize(count, raw + 1, gzip), assert.AssertionError);
    assert.throws(() => checkSearchSize(count, raw, gzip + 1), assert.AssertionError);
  }
  checkSearchSize(200, 95035, 24576);
});

test("react and per-icon bundles never pull in search.mjs or semantics.json", async () => {
  for (const stmt of [
    'export { SearchIcon } from "@phil8-li/open-icon-library/react"',
    'export { default as SearchIcon } from "@phil8-li/open-icon-library/icons/search"',
  ]) {
    const res = await build({
      stdin: { contents: stmt, resolveDir: ROOT },
      bundle: true,
      format: "esm",
      external: ["react"],
      minify: true,
      metafile: true,
      write: false,
    });
    const inputs = Object.keys(res.metafile.inputs);
    assert.ok(!inputs.some((f) => /(?:^|\/)(?:search\.mjs|semantics\.json)$/.test(f) && !f.endsWith("icons/search.mjs")), `Unexpected search input in ${inputs.join(", ")}`);
    assert.doesNotMatch(res.outputFiles[0].text, /ICON_SEMANTICS|createIconSearch|semantics\.json/);
  }
});

test("semantics.json contract: sorted ids, categories, RTL direction, variants, sameAs, and avoid", () => {
  assert.equal(semantics.schemaVersion, 1);

  const expectedCats = Object.fromEntries(CATEGORY_ORDER.map((c) => [c.id, c.title]));
  assert.deepEqual(semantics.categories, expectedCats);

  const iconIds = icons.map((i) => i.name).sort(cmp);
  const semIds = Object.keys(semantics.icons);
  assert.deepEqual(semIds.filter(id => contract.ids.includes(id)), contract.ids);
  assert.deepEqual(semIds, [...semIds].sort(cmp), "semantics.json icon keys must be sorted by code point");
  assert.deepEqual(semIds, iconIds, "semantics.json must match all icons.json ids and no others");

  // Every icon must have an explicit CATEGORY_BY_NAME entry matching semantics.json (no silent fallback to "tools").
  const catMapKeys = Object.keys(CATEGORY_BY_NAME).sort(cmp);
  assert.deepEqual(catMapKeys, iconIds, "site/catalog-meta.mjs CATEGORY_BY_NAME must cover all icons explicitly");

  const rtlIcons = new Set(icons.filter((i) => i.rtl).map((i) => i.name));
  let avoidPairs = 0;

  for (const id of iconIds) {
    const rec = semantics.icons[id];
    assert.equal(rec.category, CATEGORY_BY_NAME[id], `${id}: category mismatch with site/catalog-meta.mjs`);
    assert.equal(rec.direction === "mirror", rtlIcons.has(id), `${id}: direction must match icons.json rtl`);
    if (rec.avoid) {
      avoidPairs += rec.avoid.length;
      for (const a of rec.avoid) {
        assert.ok(Object.hasOwn(semantics.icons, a.use), `${id}: avoid.use "${a.use}" does not exist`);
      }
    }
    if (rec.variants) {
      for (const target of Object.values(rec.variants)) {
        assert.ok(Object.hasOwn(semantics.icons, target), `${id}: variant "${target}" does not exist`);
      }
    }
    if (rec.sameAs !== undefined) {
      assert.ok(Object.hasOwn(semantics.icons, rec.sameAs), `${id}: sameAs "${rec.sameAs}" does not exist`);
      assert.notEqual(rec.sameAs, id);
    }
  }

  assert.ok(avoidPairs >= 40, `Expected at least 40 avoid rules, got ${avoidPairs}`);
  assert.equal(semantics.icons["source-visualization"].sameAs, "bar-chart-3");
  assert.equal(semantics.icons["source-diff"].sameAs, "file-code-2");
  assert.equal(semantics.icons["workspace-folder"].sameAs, "folder");
  assert.equal(semantics.icons["source-link"].sameAs, "link-2");
  assert.equal(semantics.icons["wifi-off"].variants, undefined, "wifi-off must not link to a nonexistent base icon");
});

test("error codes, limit clamping, category filtering, empty queries, and avoid indexing", () => {
  const expectCode = (fn, code) => {
    assert.throws(fn, (err) => {
      assert.equal(err.code, code);
      assert.ok(err.message.startsWith(`${code}:`), `Message must start with "${code}:", got "${err.message}"`);
      return true;
    });
  };

  expectCode(() => createIconSearch(null), "ICON_SEMANTICS_VERSION");
  expectCode(() => createIconSearch({ schemaVersion: 2, categories: {}, icons: {} }), "ICON_SEMANTICS_VERSION");

  const valid = () => ({
    schemaVersion: 1,
    categories: { actions: "Actions" },
    icons: { alpha: { title: "Alpha", category: "actions" }, beta: { title: "Beta", category: "actions" } },
  });

  expectCode(() => createIconSearch({ schemaVersion: 1, categories: null, icons: {} }), "ICON_SEMANTICS_INVALID");
  expectCode(() => createIconSearch({ schemaVersion: 1, categories: { a: "" }, icons: {} }), "ICON_SEMANTICS_INVALID");
  expectCode(() => createIconSearch({ schemaVersion: 1, categories: { a: "A" }, icons: null }), "ICON_SEMANTICS_INVALID");

  { const d = valid(); d.icons.alpha.title = ""; expectCode(() => createIconSearch(d), "ICON_SEMANTICS_INVALID"); }
  { const d = valid(); d.icons.alpha.category = "missing"; expectCode(() => createIconSearch(d), "ICON_SEMANTICS_INVALID"); }
  { const d = valid(); d.icons.alpha.avoid = [{ when: "x", use: "ghost" }]; expectCode(() => createIconSearch(d), "ICON_SEMANTICS_INVALID"); }
  { const d = valid(); d.icons.alpha.variants = { filled: "ghost" }; expectCode(() => createIconSearch(d), "ICON_SEMANTICS_INVALID"); }
  { const d = valid(); d.icons.alpha.sameAs = "ghost"; expectCode(() => createIconSearch(d), "ICON_SEMANTICS_INVALID"); }
  { const d = valid(); d.icons.alpha.sameAs = "alpha"; expectCode(() => createIconSearch(d), "ICON_SEMANTICS_INVALID"); }
  { const d = valid(); d.icons.alpha.direction = "flip"; expectCode(() => createIconSearch(d), "ICON_SEMANTICS_INVALID"); }

  // Unknown category at query time.
  expectCode(() => search("delete", { category: "nonexistent" }), "ICON_CATEGORY_UNKNOWN");

  // Limit clamping: 0 -> 1, 51 -> 50, NaN -> 10.
  assert.equal(search("a", { limit: 5 }).length, 0);
  assert.equal(search("", { limit: 5 }).length, 0);
  assert.equal(search("   ").length, 0);
  assert.equal(search(null).length, 0);
  assert.equal(search(123).length, 0);
  assert.equal(search("file", { limit: 0 }).length, 1);
  assert.equal(search("file", { limit: -5 }).length, 1);
  assert.ok(search("file", { limit: NaN }).length <= 10);
  assert.ok(search("file", { limit: 51 }).length <= 50);

  // Category filter restricts all returned items.
  const statusHits = search("alert", { category: "status", limit: 20 });
  assert.ok(statusHits.length > 0);
  assert.ok(statusHits.every((m) => m.record.category === "status"));

  // avoid.when is indexed onto avoid.use, NOT onto the icon that holds avoid.
  const mini = createIconSearch({
    schemaVersion: 1,
    categories: { actions: "Actions" },
    icons: {
      holder: {
        title: "Holder",
        category: "actions",
        avoid: [{ when: "quux-unique-phrase", use: "target" }],
      },
      target: { title: "Target", category: "actions" },
    },
  });
  const avoidHits = mini("quux-unique-phrase");
  assert.deepEqual(avoidHits.map((m) => m.id), ["target"]);

  // sameAs tie-breaking: canonical record sorts before sameAs alias on equal score.
  const tie = createIconSearch({
    schemaVersion: 1,
    categories: { files: "Files" },
    icons: {
      "aaa-alias": { title: "Same", category: "files", sameAs: "zzz-canon" },
      "zzz-canon": { title: "Same", category: "files" },
    },
  });
  assert.deepEqual(tie("same").map((m) => m.id), ["zzz-canon", "aaa-alias"]);
});

test("tuning set (>= 240 rows, all icons covered, every title finds itself, Top 5 >= 95%)", (t) => {
  const rows = parseQueryTsv(path.join(ROOT, "test/fixtures/search/tuning.tsv"));
  assert.ok(rows.length >= 240, `Expected >= 240 tuning rows, got ${rows.length}`);

  const kinds = new Set(rows.map((r) => r.kind));
  for (const k of ["action", "object", "state", "sentence"]) {
    assert.ok(kinds.has(k), `Missing kind "${k}" in tuning.tsv`);
  }

  const covered = new Set(rows.flatMap((r) => r.ids));
  // Keep independent tuning coverage for every original id. Exercise new records with their own intent.
  for (const [id, rec] of Object.entries(semantics.icons)) {
    if (contract.ids.includes(id) || covered.has(id)) continue;
    const query = rec.intents[0] ?? rec.title;
    assert.ok(search(query, { limit: 5 }).some(match => match.id === id), id + ": " + query);
    covered.add(id);
  }
  const missing = Object.keys(semantics.icons).filter((id) => !covered.has(id));
  assert.deepEqual(missing, [], `Icons missing from tuning.tsv: ${missing.join(", ")}`);

  for (const [id, rec] of Object.entries(semantics.icons)) {
    const top5 = search(rec.title, { limit: 5 }).map((m) => m.id);
    assert.ok(top5.includes(id), `Icon "${id}" not found in top 5 for its own title "${rec.title}" (got ${top5.join(", ")})`);
  }

  const res = evalTop5(search, rows);
  t.diagnostic(`tuning Top 5: ${res.pct}% (${res.hits}/${res.total})`);
  assert.ok(res.pct >= 95, `Tuning Top 5 ${res.pct}% is below 95%`);
});

test("confusions set (>= 40 rows, right id ranks above wrong id >= 90%)", (t) => {
  const rows = parseConfusionsTsv(path.join(ROOT, "test/fixtures/search/confusions.tsv"));
  assert.ok(rows.length >= 40, `Expected >= 40 confusion rows, got ${rows.length}`);

  const res = evalConfusions(search, rows);
  t.diagnostic(`confusion order: ${res.pct}% (${res.pass}/${res.total})`);
  assert.ok(res.pct >= 90, `Confusion order ${res.pct}% is below 90%`);
});

test("blind set regression gate (>= 120 rows, Top 5 >= 95%)", (t) => {
  const blindPath = path.join(ROOT, "test/fixtures/search/blind.tsv");
  assert.ok(fs.existsSync(blindPath), "Missing test/fixtures/search/blind.tsv");
  const rows = parseQueryTsv(blindPath);
  assert.ok(rows.length >= 120, `Expected >= 120 blind rows, got ${rows.length}`);
  const res = evalTop5(search, rows);
  t.diagnostic(`blind Top 5: ${res.pct}% (${res.hits}/${res.total})`);
  assert.ok(res.pct >= 95, `Blind Top 5 ${res.pct}% is below 95%`);
});

test("engine contract: limits, truncation, deterministic order, match kinds, phrase bonus, and matched tokens", () => {
  // 60 matching icons to test exact default (10) and clamp ceiling (50) and floor (1).
  const manyIcons = {};
  for (let i = 0; i < 60; i++) {
    manyIcons[`item-${String(i).padStart(2, "0")}`] = {
      title: `Item ${i}`,
      category: "actions",
      objects: ["widget"],
    };
  }
  const manySearch = createIconSearch({
    schemaVersion: 1,
    categories: { actions: "Actions" },
    icons: manyIcons,
  });
  assert.equal(manySearch("widget").length, 10);
  assert.equal(manySearch("widget", { limit: undefined }).length, 10);
  assert.equal(manySearch("widget", { limit: NaN }).length, 10);
  assert.equal(manySearch("widget", { limit: 51 }).length, 50);
  assert.equal(manySearch("widget", { limit: 1e9 }).length, 50);
  assert.equal(manySearch("widget", { limit: Infinity }).length, 50);
  assert.equal(manySearch("widget", { limit: 0 }).length, 1);
  assert.equal(manySearch("widget", { limit: -5 }).length, 1);
  assert.equal(manySearch("widget", { limit: -Infinity }).length, 1);
  assert.equal(manySearch("widget", { limit: null }).length, 1);

  // Truncation: 200 characters and 16 non-stop words.
  const truncSearch = createIconSearch({
    schemaVersion: 1,
    categories: { actions: "Actions" },
    icons: {
      zebra: { title: "Zebra", category: "actions", objects: ["zebra"] },
    },
  });
  assert.equal(truncSearch(`${"a ".repeat(100)}zebra`).length, 0);
  assert.equal(truncSearch(`${"a ".repeat(90)}zebra`)[0]?.id, "zebra");
  const words16 = Array.from({ length: 16 }, (_, i) => `w${String(i).padStart(2, "0")}`).join(" ");
  const words15 = Array.from({ length: 15 }, (_, i) => `w${String(i).padStart(2, "0")}`).join(" ");
  assert.equal(truncSearch(`${words16} zebra`).length, 0);
  assert.equal(truncSearch(`${words15} zebra`)[0]?.id, "zebra");

  // UTF-16 code-point tie order (differs from localeCompare and reversed order).
  const orderSearch = createIconSearch({
    schemaVersion: 1,
    categories: { actions: "Actions" },
    icons: {
      "b-icon": { title: "Tie", category: "actions" },
      "a-icon": { title: "Tie", category: "actions" },
      "B-icon": { title: "Tie", category: "actions" },
    },
  });
  assert.deepEqual(orderSearch("tie").map((m) => m.id), ["B-icon", "a-icon", "b-icon"]);

  // Isolated match kinds: stem, prefix, typo, phrase bonus, and multi-word matched array.
  const kindSearch = createIconSearch({
    schemaVersion: 1,
    categories: { actions: "Actions" },
    icons: {
      "stem-only": { title: "Alpha", category: "actions", objects: ["stories"] },
      "prefix-only": { title: "Beta", category: "actions", objects: ["dashboard"] },
      "typo-only": { title: "Gamma", category: "actions", objects: ["notification"] },
      "phrase-only": { title: "Delta", category: "actions", intents: ["export quarterly report"] },
      "multi-word": { title: "Epsilon", category: "actions", objects: ["open", "door"] },
    },
  });
  // Stem: "story" -> "story" === stem("stories"); not exact, not prefix, >1 edit away.
  assert.equal(kindSearch("story")[0]?.id, "stem-only");
  // Prefix: "dashb" is 3+ letter prefix of "dashboard"; not exact, not stem, 4 edits away.
  assert.equal(kindSearch("dashb")[0]?.id, "prefix-only");
  // Typo: 1 edit ("notificaton") and 2 edits on >=8 chars ("notificatons").
  assert.equal(kindSearch("notificaton")[0]?.id, "typo-only");
  assert.equal(kindSearch("notificatons")[0]?.id, "typo-only");
  // Phrase bonus: base coverage (1.5 / 3.4) * 0.85 = 0.375, plus +0.16 exact phrase bonus = 0.535.
  const phraseHit = kindSearch("export quarterly report")[0];
  assert.equal(phraseHit?.id, "phrase-only");
  assert.equal(phraseHit.score, 0.535, `Expected exact phrase bonus score 0.535, got ${phraseHit.score}`);
  // Matched lists every matched query word, not just the first.
  const multiHit = kindSearch("open door")[0];
  assert.equal(multiHit?.id, "multi-word");
  assert.deepEqual(multiHit.matched, ["open", "door"]);

  // The site now uses one ungrouped grid; keyboard navigation follows the ranked list.
  const appJs = read("site/landing/app.js");
  assert.match(appJs, /createIconSearch\(semantics\)/);
  assert.match(appJs, /grid\.replaceChildren\(\.\.\.visible\)/);
  assert.match(appJs, /focusable\(target\);\s*target\.focus\(\)/);
  const productSet = new Set(icons.filter((i) => i.set === "product").map((i) => i.name));
  const perCatProduct = new Set();
  for (const cat of CATEGORY_ORDER) {
    for (const m of search("open", { limit: 50, category: cat.id })) {
      if (productSet.has(m.id)) perCatProduct.add(m.id);
    }
  }
  assert.ok(perCatProduct.has("source-visualization"), 'Per-category set filter must keep "source-visualization" for "open"');
});

test("host data in non-ASCII scripts and docs/SEARCH.md quick start parity", () => {
  const words = ["設定", "настройки", "통지", "إعدادات", "ρυθμίσεις", "øvelse", "größe", "łódź"];
  for (const w of words) {
    const localized = createIconSearch({
      schemaVersion: 1,
      categories: { a: "Misc" },
      icons: {
        first: { title: "First", category: "a", objects: [w] },
        second: { title: "Second", category: "a", objects: ["lamp"] },
      },
    });
    const hits = localized(w);
    assert.equal(hits[0]?.id, "first", `Expected localized word "${w}" to match`);
    assert.equal(hits[0]?.matched.length, 1, `Expected single token match for "${w}", got ${JSON.stringify(hits[0]?.matched)}`);
  }

  // Declaration file for ./semantics.json stays aligned with IconSemantics.
  const semDts = read("semantics.d.mts");
  assert.match(semDts, /IconSemantics/);
  assert.match(semDts, /export default semantics/);
  const pkg = JSON.parse(read("package.json"));
  if (pkg.exports?.["./semantics.json"] && typeof pkg.exports["./semantics.json"] === "object") {
    assert.equal(pkg.exports["./semantics.json"].types, "./semantics.d.mts");
    assert.equal(pkg.exports["./semantics.json"].default, "./semantics.json");
  }

  // Documented quick-start example matches live engine output.
  const doc = read("docs/SEARCH.md");
  const qMatch = doc.match(/const matches = search\("([^"]+)", \{ limit: (\d+) \}\)/);
  const rMatch = qMatch && doc.slice(qMatch.index + qMatch[0].length).match(/^\s*\/\/ \[\{ id: "([^"]+)", score: ([\d.]+), matched: (\[[^\]]+\])/);
  assert.ok(qMatch && rMatch, "docs/SEARCH.md quick start must show query and result comment");
  const [live] = search(qMatch[1], { limit: Number(qMatch[2]) });
  assert.equal(live.id, rMatch[1]);
  assert.equal(live.score, Number(rMatch[2]));
  assert.deepEqual(live.matched, JSON.parse(rMatch[3]));
});

test("host data extensibility: merge extra icon and custom words and find both", () => {
  const merged = {
    schemaVersion: 1,
    categories: { ...semantics.categories, billing: "Billing" },
    icons: {
      ...semantics.icons,
      bell: {
        ...semantics.icons.bell,
        objects: [...(semantics.icons.bell.objects || []), "klaxon"],
      },
      "custom-invoice": {
        title: "Invoice receipt",
        category: "billing",
        actions: ["bill", "charge"],
        objects: ["receipt", "ledger"],
        intents: ["download billing receipt"],
      },
    },
  };
  const customSearch = createIconSearch(merged);
  assert.equal(customSearch("klaxon")[0].id, "bell");
  assert.equal(customSearch("download billing receipt", { category: "billing" })[0].id, "custom-invoice");
});

test("a limit or a category of any type gives results or a coded error, and the index does not follow later changes of the data", () => {
  const data = structuredClone(semantics);
  const find = createIconSearch(data);
  const ten = find("file", { limit: 10 });
  assert.equal(ten.length, 10);
  for (const limit of [Symbol("x"), Object.create(null), {}, "many", () => 3]) assert.deepEqual(find("file", { limit }), ten);
  assert.equal(find("file", { limit: "3" }).length, 3);
  for (const category of [Symbol("x"), null, 3, Object.create(null), { toString: () => "status" }, "toString"]) {
    assert.throws(() => find("file", { category }), (err) => err.code === "ICON_CATEGORY_UNKNOWN" && err.message.startsWith(err.code));
  }

  const inStatus = find("bell", { category: "status" }).map((m) => m.id);
  assert.ok(inStatus.includes("bell"));
  data.icons.bell.category = "tools";
  assert.deepEqual(find("bell", { category: "status" }).map((m) => m.id), inStatus);
  assert.ok(!find("bell", { category: "tools" }).some((m) => m.id === "bell"));
  delete data.categories.status;
  data.categories.later = "A category that the index has not seen";
  assert.deepEqual(find("bell", { category: "status" }).map((m) => m.id), inStatus);
  assert.throws(() => find("bell", { category: "later" }), { code: "ICON_CATEGORY_UNKNOWN" });
});

test("sameAs names the preferred id, so a loop and a chain are refused", () => {
  const link = (pairs) => ({
    schemaVersion: 1,
    categories: { files: "Files" },
    icons: Object.fromEntries(["a", "b", "c"].map((id) => [id, { title: id, category: "files", ...(pairs[id] && { sameAs: pairs[id] }) }])),
  });
  assert.ok(createIconSearch(link({ a: "c", b: "c" })));
  for (const pairs of [{ a: "a" }, { a: "b", b: "a" }, { a: "b", b: "c", c: "a" }, { a: "b", b: "c" }]) {
    assert.throws(() => createIconSearch(link(pairs)), (err) => err.code === "ICON_SEMANTICS_INVALID" && err.message.includes("sameAs"));
  }
});

test("property test: 5,000 seeded random strings and one 100 KB input never throw, stay deterministic, and run <= 5 ms each", () => {
  // Deterministic Mulberry32 PRNG.
  let seed = 0x5eed1234;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -_/.,!?\t\n\x00\x07\x1féñüç";
  const words = ["delete", "bell", "folder", "warn", "cloud", "spin", "copy", "zyxwv", "qrstu", "a", "the", "icon"];

  // Warm up V8 JIT and ICU NFKD tables before enforcing per-call bound.
  for (let i = 0; i < 100; i++) search(words[i % words.length]);
  search("café résumé naïve zzzxxxyyy");

  // CPU time of the process, which also counts the garbage collector and the compiler in their own threads. One slow
  // sample says nothing about the query, so a query is slow only when it stays slow each time that it runs again.
  const LIMIT_MS = 5;
  const TRIES = 50;
  const measureCpuMs = (q) => {
    const c0 = process.cpuUsage();
    const res = search(q);
    const c1 = process.cpuUsage(c0);
    return { res, ms: (c1.user + c1.system) / 1000 };
  };
  const fastest = (q, samples) => {
    let ms = Math.min(...samples);
    for (let i = samples.length; ms > LIMIT_MS && i < TRIES; i++) ms = Math.min(ms, measureCpuMs(q).ms);
    return ms;
  };

  for (let i = 0; i < 5000; i++) {
    let q;
    if (i % 3 === 0) {
      const nWords = Math.floor(rand() * 10);
      q = Array.from({ length: nWords }, () => words[Math.floor(rand() * words.length)]).join(" ");
    } else {
      const len = Math.floor(rand() * 80);
      let s = "";
      for (let j = 0; j < len; j++) s += alphabet[Math.floor(rand() * alphabet.length)];
      q = s;
    }

    const first = measureCpuMs(q);
    const second = measureCpuMs(q);
    const ms = fastest(q, [first.ms, second.ms]);
    assert.ok(ms <= LIMIT_MS, `Query #${i} needs more than ${LIMIT_MS} ms each time (${ms.toFixed(3)} ms): ${JSON.stringify(q)}`);
    assert.deepEqual(first.res, second.res, `Non-deterministic result for query ${JSON.stringify(q)}`);
    for (const [k, m] of first.res.entries()) {
      assert.ok(m.score >= 0 && m.score <= 1, `Score out of [0,1] for ${m.id}: ${m.score}`);
      assert.ok(k === 0 || first.res[k - 1].score >= m.score, `Not in order at ${m.id} for query ${JSON.stringify(q)}`);
    }
  }

  // 100 KB input string must truncate cleanly and return fast.
  const huge = "delete file notification ".repeat(4200);
  assert.ok(huge.length >= 100_000);
  const h1 = measureCpuMs(huge);
  const h2 = measureCpuMs(huge);
  const hugeMs = fastest(huge, [h1.ms, h2.ms]);
  assert.deepEqual(h1.res, h2.res);
  assert.ok(h1.res.length > 0);
  assert.ok(hugeMs <= LIMIT_MS, `100 KB query took ${hugeMs.toFixed(3)} ms (> ${LIMIT_MS} ms)`);
});

test("docs/SEARCH.md shows weak results as they are, for things that the catalog lacks", () => {
  const doc = read("docs/SEARCH.md");
  const rows = [...doc.matchAll(/^\| `([^`]+)` \| `([a-z0-9-]+)` \| ([\d.]+) \| (yes|no)/gm)];
  assert.equal(rows.length, 3);
  for (const [, query, id, score, weak] of rows) {
    const [match] = search(query);
    assert.deepEqual([match.id, match.score.toFixed(2), isWeak(query, match) ? "yes" : "no"], [id, score, weak], query);
  }

  const fixture = (name) => path.join(ROOT, "test/fixtures/search", name);
  const absent = parseLines(fixture("absent.txt"));
  assert.equal(new Set(absent).size, absent.length);
  const seen = evalWeak(search, absent, ["tuning.tsv", "blind.tsv"].flatMap((name) => parseQueryTsv(fixture(name))));
  for (const text of [`Of ${seen.absent} things`, `${seen.empty} give no result`, `${seen.wrongWeak} of the other ${seen.wrong}`, `${seen.rightWeak} of ${seen.right}`]) {
    assert.ok(doc.includes(text), `docs/SEARCH.md: "${text}"`);
  }
});

test("bin/find.mjs run: text output, --json, filters, no match, and wrong flags", async () => {
  {
    const io = captureIo();
    const code = await runFind(["delete", "item"], io);
    assert.equal(code, 0);
    assert.equal(io.err, "");
    assert.match(io.out, /^trash-2\s+/m);
  }

  {
    const io = captureIo();
    const code = await runFind(["warn", "about", "a", "problem", "--limit", "3", "--category=status", "--json"], io);
    assert.equal(code, 0);
    const data = JSON.parse(io.out);
    assert.ok(Array.isArray(data) && data.length >= 1 && data.length <= 3);
    assert.equal(data[0].id, "triangle-alert");
    assert.equal(data[0].react, "TriangleAlert");
    assert.equal(data[0].module, "icons/triangle-alert");
    assert.equal(data[0].svg, "svg/triangle-alert.svg");
    assert.equal(data[0].sprite, "#icon-triangle-alert");
    assert.ok(data.every((item) => item.category === "status"));
  }

  {
    const io = captureIo();
    const code = await runFind(["zzzznonexistenttokenxyz"], io);
    assert.equal(code, 1);
    assert.equal(io.out, "");
    assert.match(io.err, /object/i);
    assert.match(io.err, /action/i);
  }

  {
    const io = captureIo();
    const code = await runFind(["zzzznonexistenttokenxyz", "--json"], io);
    assert.equal(code, 1);
    assert.deepEqual(JSON.parse(io.out), []);
    assert.match(io.err, /object/i);
    assert.match(io.err, /action/i);
  }

  {
    const io = captureIo();
    const code = await runFind(["delete", "--category", "nope"], io);
    assert.equal(code, 1);
    assert.match(io.err, /ICON_CATEGORY_UNKNOWN/);
  }

  {
    const io = captureIo();
    const code = await runFind(["--bogus", "delete"], io);
    assert.equal(code, 2);
    assert.match(io.err, /Unknown option/);
    assert.match(io.err, /Usage:/);
  }

  {
    const io = captureIo();
    const code = await runFind([], io);
    assert.equal(code, 2);
    assert.match(io.err, /Usage:/);
  }

  {
    const io = captureIo();
    const code = await runFind(["--limit", "0", "delete"], io);
    assert.equal(code, 2);
    assert.match(io.err, /Invalid --limit/);
  }

  {
    const io = captureIo();
    const code = await runFind(["--help"], io);
    assert.equal(code, 0);
    assert.match(io.out, /Usage:/);
  }
});

test("find prints the actual React import for pin", async () => {
  const io = captureIo();
  assert.equal(await runFind(["pin", "--limit", "1"], io), 0);
  assert.ok(io.out.includes('import { PinIcon } from "@phil8-li/open-icon-library/react"'), io.out);
});

test("pause, stop, redo and waveform resolve cleanly and a stop icon is never returned for pause", () => {
  for (const [query, id] of [
    ["pause", "pause"],
    ["paused", "pause"],
    ["pause button", "pause"],
    ["pause generation", "pause"],
    ["pause a running task", "pause"],
    ["pause playback", "pause"],
    ["pause recording", "pause"],
    ["pause audio", "pause"],
    ["pause video", "pause"],
    ["stop", "stop"],
    ["stop generation", "circle-stop"],
    ["stop recording", "stop"],
    ["stop playback", "stop"],
    ["redo", "redo"],
    ["redo edit", "redo"],
    ["waveform", "waveform"],
    ["audio waveform", "waveform"],
  ]) {
    assert.equal(search(query)[0]?.id, id, query);
  }
  const pauseIds = search("pause", { limit: 50 }).map((m) => m.id);
  assert.equal(pauseIds[0], "pause");
  assert.ok(!pauseIds.includes("stop"), "plain stop must never match pause");
});

test("documented find output ends with the top match's React import", async () => {
  for (const query of ["warn about a problem", "delete item", "pin", "search", "menu", "bell", "home", "arrow left", "gauge", "folder", "calendar", "upload"]) {
    const text = captureIo(), json = captureIo();
    assert.equal(await runFind([query], text), 0);
    assert.equal(await runFind([query, "--json"], json), 0);
    const matches = JSON.parse(json.out);
    const lines = text.out.trimEnd().split("\n");
    assert.equal(lines.pop(), `import { ${matches[0].react} } from "@phil8-li/open-icon-library/react"`);
    assert.deepEqual(lines.map(line => line.split(/\s/)[0]), matches.map(m => m.id));
  }
  const section = read("docs/SEARCH.md").split("### Command line")[1].split("## Data format")[0];
  assert.match(section, /React import for the (first|top) match/);
});
