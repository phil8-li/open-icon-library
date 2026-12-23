import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { run as runFind } from "../bin/find.mjs";
import { evalConfusions, evalTop5, parseConfusionsTsv, parseQueryTsv } from "../scripts/search-eval.mjs";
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
  const rawGz = gzipSync(rawBuf, { level: 9 }).length;
  assert.ok(rawBuf.length <= 95000, `semantics.json raw ${rawBuf.length} B exceeds 95,000 B budget`);
  assert.ok(rawGz <= 24576, `semantics.json gzip ${rawGz} B exceeds 24,576 B budget`);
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

test("semantics.json contract: 175 sorted ids, categories, RTL direction, variants, sameAs, and avoid", () => {
  assert.equal(semantics.schemaVersion, 1);

  const expectedCats = Object.fromEntries(CATEGORY_ORDER.map((c) => [c.id, c.title]));
  assert.deepEqual(semantics.categories, expectedCats);

  const iconIds = icons.map((i) => i.name).sort(cmp);
  const semIds = Object.keys(semantics.icons);
  assert.equal(semIds.length, 175);
  assert.deepEqual(semIds, [...semIds].sort(cmp), "semantics.json icon keys must be sorted by code point");
  assert.deepEqual(semIds, iconIds, "semantics.json must match all 175 icons.json ids and no others");

  // Every icon must have an explicit CATEGORY_BY_NAME entry matching semantics.json (no silent fallback to "tools").
  const catMapKeys = Object.keys(CATEGORY_BY_NAME).sort(cmp);
  assert.deepEqual(catMapKeys, iconIds, "site/catalog-meta.mjs CATEGORY_BY_NAME must cover all 175 icons explicitly");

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

test("tuning set (>= 240 rows, all 175 icons covered, every title finds itself, Top 5 >= 95%)", (t) => {
  const rows = parseQueryTsv(path.join(ROOT, "test/fixtures/search/tuning.tsv"));
  assert.ok(rows.length >= 240, `Expected >= 240 tuning rows, got ${rows.length}`);

  const kinds = new Set(rows.map((r) => r.kind));
  for (const k of ["action", "object", "state", "sentence"]) {
    assert.ok(kinds.has(k), `Missing kind "${k}" in tuning.tsv`);
  }

  const covered = new Set(rows.flatMap((r) => r.ids));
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

test("blind set regression gate when test/fixtures/search/blind.tsv exists", (t) => {
  const blindPath = path.join(ROOT, "test/fixtures/search/blind.tsv");
  if (!fs.existsSync(blindPath)) {
    t.diagnostic("blind.tsv not yet written by reviewer; skipping gate until added");
    return;
  }
  const rows = parseQueryTsv(blindPath);
  assert.ok(rows.length >= 120, `Expected >= 120 blind rows, got ${rows.length}`);
  const res = evalTop5(search, rows);
  t.diagnostic(`blind Top 5: ${res.pct}% (${res.hits}/${res.total})`);
  assert.ok(res.pct >= 95, `Blind Top 5 ${res.pct}% is below 95%`);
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

  const measureCpuMs = (q) => {
    const c0 = process.cpuUsage();
    const res = search(q);
    const c1 = process.cpuUsage(c0);
    return { res, ms: (c1.user + c1.system) / 1000 };
  };

  let maxMs = 0;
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
    const dt = Math.min(first.ms, second.ms);
    if (dt > maxMs) maxMs = dt;

    assert.ok(dt <= 5, `Query #${i} exceeded 5 ms (${dt.toFixed(3)} ms): ${JSON.stringify(q)}`);
    assert.deepEqual(first.res, second.res, `Non-deterministic result for query ${JSON.stringify(q)}`);
    for (const m of first.res) {
      assert.ok(m.score >= 0 && m.score <= 1, `Score out of [0,1] for ${m.id}: ${m.score}`);
    }
  }

  // 100 KB input string must truncate cleanly and return fast.
  const huge = "delete file notification ".repeat(4200);
  assert.ok(huge.length >= 100_000);
  const h1 = measureCpuMs(huge);
  const h2 = measureCpuMs(huge);
  const hugeMs = Math.min(h1.ms, h2.ms);
  assert.deepEqual(h1.res, h2.res);
  assert.ok(h1.res.length > 0);
  assert.ok(hugeMs <= 5, `100 KB query took ${hugeMs.toFixed(3)} ms (> 5 ms)`);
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
