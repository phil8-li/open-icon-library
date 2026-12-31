#!/usr/bin/env node
// Evaluation and timing harness for semantic icon search.
// Usage: node scripts/search-eval.mjs [--timing] [--json <file>]

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { createIconSearch } from "../search.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "test/fixtures/search");

const STOP = new Set(
  "a an the to of for my this that please icon icons is are be it i me we our your with and or from want need something".split(" ")
);

function rawTokens(s) {
  return String(s)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}\p{M}]+/u)
    .filter(Boolean);
}

export function stem(w) {
  const n = w.length;
  if (n <= 3) return w;
  if (n > 4 && (w.endsWith("ies") || w.endsWith("ied"))) return w.slice(0, -3) + "y";
  let s = w;
  if (n > 4 && /(?:ss|sh|ch|x|z)es$/.test(s)) s = s.slice(0, -2);
  else if (s.endsWith("s") && !/(?:ss|us|is)$/.test(s)) s = s.slice(0, -1);
  else if (n > 5 && s.endsWith("ing")) {
    s = s.slice(0, -3);
    if (s.length >= 4 && s[s.length - 1] === s[s.length - 2] && !/[ls]$/.test(s)) s = s.slice(0, -1);
  } else if (n > 4 && s.endsWith("ed")) {
    s = s.slice(0, -2);
    if (s.length >= 4 && s[s.length - 1] === s[s.length - 2] && !/[ls]$/.test(s)) s = s.slice(0, -1);
  }
  return s.length >= 5 && s.endsWith("e") && s[s.length - 2] !== "e" ? s.slice(0, -1) : s;
}

function tokenize(s) {
  return rawTokens(s).filter((t) => !STOP.has(t));
}

// Control scorer: Robertson & Zaragoza (2009) field-weighted BM25F.
export function createBm25fSearch(semantics) {
  const ids = Object.keys(semantics.icons).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const N = ids.length;
  const records = ids.map((id) => semantics.icons[id]);
  const idToIdx = new Map(ids.map((id, i) => [id, i]));
  const hasSameAs = records.map((r) => (r.sameAs ? 1 : 0));

  const fieldDefs = [
    { name: "title", w: 3.0, b: 0.75 },
    { name: "actions", w: 3.0, b: 0.5 },
    { name: "objects", w: 2.5, b: 0.5 },
    { name: "states", w: 2.5, b: 0.5 },
    { name: "label", w: 2.0, b: 0.75 },
    { name: "intents", w: 1.5, b: 0.5 },
    { name: "category", w: 0.5, b: 0.5 },
  ];

  const docFields = Array.from({ length: N }, () =>
    Object.fromEntries(fieldDefs.map((f) => [f.name, []]))
  );

  for (let i = 0; i < N; i++) {
    const r = records[i];
    const df = docFields[i];
    df.title.push(...tokenize(ids[i]), ...tokenize(r.title));
    if (r.actions) for (const s of r.actions) df.actions.push(...tokenize(s));
    if (r.objects) for (const s of r.objects) df.objects.push(...tokenize(s));
    if (r.states) for (const s of r.states) df.states.push(...tokenize(s));
    if (r.label) df.label.push(...tokenize(r.label));
    if (r.intents) for (const s of r.intents) df.intents.push(...tokenize(s));
    df.category.push(...tokenize(r.category), ...tokenize(semantics.categories[r.category]));
  }
  for (let i = 0; i < N; i++) {
    for (const a of records[i].avoid || []) {
      const target = idToIdx.get(a.use);
      if (target !== undefined) docFields[target].intents.push(...tokenize(a.when));
    }
  }

  const avgLen = {};
  for (const f of fieldDefs) {
    let total = 0;
    for (let i = 0; i < N; i++) total += docFields[i][f.name].length;
    avgLen[f.name] = Math.max(1, total / Math.max(1, N));
  }

  // Stemmed TF per doc per field + document frequency per stemmed term.
  const tf = Array.from({ length: N }, () => new Map());
  const dfCount = new Map();
  const k1 = 1.2;

  for (let i = 0; i < N; i++) {
    const seenTerms = new Set();
    for (const f of fieldDefs) {
      const toks = docFields[i][f.name];
      const len = toks.length;
      if (!len) continue;
      const counts = new Map();
      for (const tok of toks) {
        const st = stem(tok);
        counts.set(st, (counts.get(st) || 0) + 1);
      }
      const norm = 1 - f.b + f.b * (len / avgLen[f.name]);
      for (const [st, c] of counts) {
        seenTerms.add(st);
        const contrib = (f.w * c) / norm;
        tf[i].set(st, (tf[i].get(st) || 0) + contrib);
      }
    }
    for (const st of seenTerms) dfCount.set(st, (dfCount.get(st) || 0) + 1);
  }

  return function bm25f(query, options = {}) {
    const limit = Math.min(50, Math.max(1, Number(options.limit) || 10));
    const qToks = [...new Set(tokenize(String(query || "").slice(0, 200)).slice(0, 16))];
    if (!qToks.length) return [];

    const scored = [];
    for (let i = 0; i < N; i++) {
      if (options.category && records[i].category !== options.category) continue;
      let score = 0;
      const matched = [];
      for (const q of qToks) {
        const st = stem(q);
        const pseudoTf = tf[i].get(st);
        if (!pseudoTf) continue;
        const df = dfCount.get(st) || 1;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        score += idf * (pseudoTf / (k1 + pseudoTf));
        matched.push(q);
      }
      if (score > 0) scored.push({ i, id: ids[i], score, matched, record: records[i] });
    }
    scored.sort((a, b) =>
      b.score - a.score || hasSameAs[a.i] - hasSameAs[b.i] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    );
    return scored.slice(0, limit).map(({ id, score, matched, record }) => ({ id, score, matched, record }));
  };
}

export function parseQueryTsv(filePath) {
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  const rows = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    rows.push({
      kind: parts[0].trim(),
      query: parts[1].trim(),
      ids: parts[2].split(",").map((s) => s.trim()).filter(Boolean),
    });
  }
  return rows;
}

export function parseConfusionsTsv(filePath) {
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  const rows = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    rows.push({ query: parts[0].trim(), right: parts[1].trim(), wrong: parts[2].trim() });
  }
  return rows;
}

export function evalTop5(searchFn, rows) {
  let hits = 0;
  const misses = [];
  const byKind = {};
  for (const row of rows) {
    const res = searchFn(row.query, { limit: 5 });
    const topIds = res.map((m) => m.id);
    const ok = row.ids.some((want) => topIds.includes(want));
    if (!byKind[row.kind]) byKind[row.kind] = { hits: 0, total: 0 };
    byKind[row.kind].total += 1;
    if (ok) {
      hits += 1;
      byKind[row.kind].hits += 1;
    } else {
      misses.push({ kind: row.kind, query: row.query, want: row.ids, got: topIds });
    }
  }
  return {
    hits,
    total: rows.length,
    pct: rows.length ? Number(((hits / rows.length) * 100).toFixed(2)) : 0,
    byKind,
    misses,
  };
}

export function evalConfusions(searchFn, rows) {
  let pass = 0;
  const misses = [];
  for (const row of rows) {
    const res = searchFn(row.query, { limit: 50 });
    const rIdx = res.findIndex((m) => m.id === row.right);
    const wIdx = res.findIndex((m) => m.id === row.wrong);
    const ok = rIdx !== -1 && (wIdx === -1 || rIdx < wIdx);
    if (ok) pass += 1;
    else misses.push({ ...row, rightRank: rIdx, wrongRank: wIdx, top5: res.slice(0, 5).map((m) => m.id) });
  }
  return {
    pass,
    total: rows.length,
    pct: rows.length ? Number(((pass / rows.length) * 100).toFixed(2)) : 0,
    misses,
  };
}

/** The rule of docs/SEARCH.md for a result that does not fit: a low score, or a word of the request without a match. */
export function isWeak(query, match) {
  return match.score < 0.5 || tokenize(query).some((word) => !match.matched.includes(word));
}

/** How often that rule finds a wrong first result, for things that the catalog lacks, and how often it doubts a right one. */
export function evalWeak(searchFn, absent, rows) {
  const first = (query) => searchFn(query, { limit: 1 })[0];
  const wrong = absent.map((query) => ({ query, match: first(query) })).filter((row) => row.match);
  const right = rows.map((row) => ({ ...row, match: first(row.query) })).filter((row) => row.ids.includes(row.match?.id));
  const weak = (list) => list.filter((row) => isWeak(row.query, row.match)).length;
  return { absent: absent.length, empty: absent.length - wrong.length, wrong: wrong.length, wrongWeak: weak(wrong), right: right.length, rightWeak: weak(right) };
}

export function parseLines(filePath) {
  return fs.readFileSync(filePath, "utf8").split(/\r?\n/).filter((line) => line.trim() && !line.startsWith("#"));
}

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const n = sorted.length;
  const rank = (q) => sorted[Math.min(n - 1, Math.max(0, Math.ceil(q * n) - 1))];
  const mid = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const round = (v) => Number(v.toFixed(4));
  return {
    n,
    median: n ? round(mid) : null,
    p95: n >= 20 ? round(rank(0.95)) : null,
    p99: n >= 100 ? round(rank(0.99)) : null,
    max: n ? round(sorted[n - 1]) : null,
  };
}

function repeatSemantics(semantics, factor) {
  const icons = {};
  const baseEntries = Object.entries(semantics.icons);
  for (let copy = 0; copy < factor; copy++) {
    const suffix = copy === 0 ? "" : `-copy-${copy}`;
    for (const [id, rec] of baseEntries) {
      const next = { ...rec };
      if (rec.avoid) next.avoid = rec.avoid.map((a) => ({ when: a.when, use: a.use + suffix }));
      if (rec.variants) {
        next.variants = Object.fromEntries(Object.entries(rec.variants).map(([k, v]) => [k, v + suffix]));
      }
      if (rec.sameAs) next.sameAs = rec.sameAs + suffix;
      icons[id + suffix] = next;
    }
  }
  return { schemaVersion: 1, categories: { ...semantics.categories }, icons };
}

function gitCmd(args) {
  try {
    return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function captureEnv() {
  let hw = null;
  let osLabel = `${os.platform()} ${os.release()}`;
  try {
    hw = execFileSync("sysctl", ["-n", "machdep.cpu.brand_string"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    const pv = execFileSync("sw_vers", ["-productVersion"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    const bv = execFileSync("sw_vers", ["-buildVersion"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    osLabel = `macOS ${pv} (${bv})`;
  } catch {
    hw = os.cpus()[0]?.model || null;
  }
  return {
    hardware: hw,
    cores: os.cpus().length,
    memoryGB: Math.round(os.totalmem() / 2 ** 30),
    os: osLabel,
    node: process.version,
    v8: process.versions.v8,
    loadAverage: os.loadavg().map((v) => Number(v.toFixed(2))),
    startedAt: new Date().toISOString(),
  };
}

async function measureEngineGzip() {
  try {
    const { build } = await import("esbuild");
    const res = await build({
      entryPoints: [path.join(ROOT, "search.mjs")],
      bundle: true,
      format: "esm",
      minify: true,
      write: false,
    });
    const minBytes = res.outputFiles[0].contents.length;
    const gzBytes = gzipSync(res.outputFiles[0].contents, { level: 9 }).length;
    return { minBytes, gzBytes };
  } catch {
    const raw = fs.readFileSync(path.join(ROOT, "search.mjs"));
    return { minBytes: raw.length, gzBytes: gzipSync(raw, { level: 9 }).length };
  }
}

async function main() {
  const argv = process.argv.slice(2);
  let jsonOut = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--json" && argv[i + 1]) jsonOut = argv[++i];
    // The timings are always printed. The flag exists so that the gates can be called the same way.
    else if (argv[i] !== "--timing") {
      console.error(`search-eval: cannot use "${argv[i]}"\nusage: search-eval.mjs [--timing] [--json out.json]`);
      process.exit(2);
    }
  }

  const semRaw = fs.readFileSync(path.join(ROOT, "semantics.json"));
  const semantics = JSON.parse(semRaw.toString("utf8"));
  const tuningRows = parseQueryTsv(path.join(FIXTURES, "tuning.tsv"));
  const confusionRows = parseConfusionsTsv(path.join(FIXTURES, "confusions.tsv"));
  const blindPath = path.join(FIXTURES, "blind.tsv");
  const blindRows = fs.existsSync(blindPath) ? parseQueryTsv(blindPath) : null;

  const search = createIconSearch(semantics);
  const bm25f = createBm25fSearch(semantics);

  const tuningRes = evalTop5(search, tuningRows);
  const bm25fRes = evalTop5(bm25f, tuningRows);
  const confRes = evalConfusions(search, confusionRows);
  const bm25fConfRes = evalConfusions(bm25f, confusionRows);
  const blindRes = blindRows ? evalTop5(search, blindRows) : null;

  const weak = evalWeak(search, parseLines(path.join(FIXTURES, "absent.txt")), [...tuningRows, ...(blindRows ?? [])]);

  // Timing: index build (3 warm-up, 30 rounds).
  for (let i = 0; i < 3; i++) createIconSearch(semantics);
  const buildSamples = [];
  for (let i = 0; i < 30; i++) {
    const t0 = performance.now();
    createIconSearch(semantics);
    buildSamples.push(performance.now() - t0);
  }
  const buildStats = stats(buildSamples);

  // Timing: 1,000 queries after 100 warm-up at 175 icons.
  const queries = tuningRows.map((r) => r.query);
  for (let i = 0; i < 100; i++) search(queries[i % queries.length], { limit: 10 });
  const querySamples = [];
  for (let i = 0; i < 1000; i++) {
    const q = queries[i % queries.length];
    const t0 = performance.now();
    search(q, { limit: 10 });
    querySamples.push(performance.now() - t0);
  }
  const queryStats = stats(querySamples);

  // Timing: 10x scale (1,750 icons), 1,000 queries after 100 warm-up.
  const sem10x = repeatSemantics(semantics, 10);
  const search10x = createIconSearch(sem10x);
  for (let i = 0; i < 100; i++) search10x(queries[i % queries.length], { limit: 10 });
  const query10xSamples = [];
  for (let i = 0; i < 1000; i++) {
    const q = queries[i % queries.length];
    const t0 = performance.now();
    search10x(q, { limit: 10 });
    query10xSamples.push(performance.now() - t0);
  }
  const query10xStats = stats(query10xSamples);

  const engineSize = await measureEngineGzip();
  const dataRaw = semRaw.length;
  const dataGzip = gzipSync(semRaw, { level: 9 }).length;

  const singleMetric = (fields, value) => ({
    warmup: 0,
    samples: value === null ? [] : [value],
    n: value === null ? 0 : 1,
    median: value,
    p95: null,
    p99: null,
    max: value,
    notes: "",
    ...fields,
  });

  const thin = (arr) => {
    const step = Math.ceil(arr.length / 200);
    return step > 1 ? arr.filter((_, i) => i % step === 0).map((v) => Number(v.toFixed(4))) : arr.map((v) => Number(v.toFixed(4)));
  };

  const iconCount = Object.keys(semantics.icons).length;
  const iconCount10x = iconCount * 10;
  const payload = {
    repo: "open-icon-library",
    suite: "search-eval",
    label: "after",
    commit: gitCmd(["rev-parse", "HEAD"]),
    dirty: Boolean(gitCmd(["status", "--porcelain"])),
    command: `node scripts/search-eval.mjs${jsonOut ? ` --json ${jsonOut}` : ""}`,
    env: captureEnv(),
    metrics: [
      singleMetric(
        {
          id: "search-tuning-top5",
          title: "Top 5 hit rate on tuning set (coverage engine)",
          unit: "%",
          better: "higher",
          scope: "algorithm",
          input: `${tuningRows.length} queries over ${Object.keys(semantics.icons).length} icons`,
          target: ">= 95",
          notes: `${tuningRes.hits}/${tuningRes.total} hits; byKind=${JSON.stringify(tuningRes.byKind)}`,
        },
        tuningRes.pct
      ),
      singleMetric(
        {
          id: "search-tuning-bm25f-top5",
          title: "Top 5 hit rate on tuning set (BM25F control)",
          unit: "%",
          better: "higher",
          scope: "algorithm",
          input: `${tuningRows.length} queries over ${Object.keys(semantics.icons).length} icons`,
          target: null,
          notes: `${bm25fRes.hits}/${bm25fRes.total} hits; BM25F confusion order=${bm25fConfRes.pct}% (${bm25fConfRes.pass}/${bm25fConfRes.total})`,
        },
        bm25fRes.pct
      ),
      singleMetric(
        {
          id: "search-confusion-order",
          title: "Confusion pairs with right id ranked above wrong id",
          unit: "%",
          better: "higher",
          scope: "algorithm",
          input: `${confusionRows.length} near-neighbour pairs`,
          target: ">= 90",
          notes: `${confRes.pass}/${confRes.total} ordered right > wrong`,
        },
        confRes.pct
      ),
      singleMetric(
        {
          id: "search-blind-top5",
          title: "Top 5 hit rate on blind set",
          unit: "%",
          better: "higher",
          scope: "algorithm",
          input: blindRows ? `${blindRows.length} blind queries` : "blind.tsv absent",
          target: ">= 95",
          notes: blindRes ? `${blindRes.hits}/${blindRes.total} hits` : "blind.tsv absent",
        },
        blindRes ? blindRes.pct : null
      ),
      {
        id: "search-query",
        title: `Single query latency at ${iconCount} icons`,
        unit: "ms",
        better: "lower",
        scope: "algorithm",
        input: `1000 queries over ${iconCount} icons`,
        warmup: 100,
        samples: thin(querySamples),
        ...queryStats,
        target: "<= 0.5",
        notes: "p95 target <= 0.5 ms",
      },
      {
        id: "search-index-build",
        title: `Index build latency at ${iconCount} icons`,
        unit: "ms",
        better: "lower",
        scope: "algorithm",
        input: `${iconCount} icon records`,
        warmup: 3,
        samples: thin(buildSamples),
        ...buildStats,
        target: "<= 10",
        notes: "median target <= 10 ms",
      },
      {
        id: "search-query-10x",
        title: `Single query latency at ${iconCount10x.toLocaleString("en-US")} icons (10x catalog)`,
        unit: "ms",
        better: "lower",
        scope: "algorithm",
        input: `1000 queries over ${iconCount10x} icons`,
        warmup: 100,
        samples: thin(query10xSamples),
        ...query10xStats,
        target: "<= 2",
        notes: "p95 target <= 2 ms",
      },
      singleMetric(
        {
          id: "search-engine-gzip",
          title: "search.mjs minified + gzip size",
          unit: "B",
          better: "lower",
          scope: "library",
          input: "esbuild minify + gzip -9",
          target: "<= 3072",
          notes: `${engineSize.minBytes} B minified`,
        },
        engineSize.gzBytes
      ),
      singleMetric(
        {
          id: "search-data-raw",
          title: "semantics.json raw size",
          unit: "B",
          better: "lower",
          scope: "library",
          input: `${iconCount} icon semantic records`,
          target: "<= 95000",
          notes: "",
        },
        dataRaw
      ),
      singleMetric(
        {
          id: "search-data-gzip",
          title: "semantics.json gzip size",
          unit: "B",
          better: "lower",
          scope: "library",
          input: `${iconCount} icon semantic records (gzip -9)`,
          target: "<= 24576",
          notes: "",
        },
        dataGzip
      ),
    ],
  };

  console.log(`search-tuning-top5:       ${tuningRes.pct}% (${tuningRes.hits}/${tuningRes.total}) [target >= 95%]`);
  console.log(`search-tuning-bm25f-top5: ${bm25fRes.pct}% (${bm25fRes.hits}/${bm25fRes.total}) [control]`);
  console.log(`search-confusion-order:   ${confRes.pct}% (${confRes.pass}/${confRes.total}) [target >= 90%] (BM25F: ${bm25fConfRes.pct}%)`);
  console.log(`search-blind-top5:        ${blindRes ? `${blindRes.pct}% (${blindRes.hits}/${blindRes.total})` : "N/A (blind.tsv not present)"} [target >= 95%]`);
  console.log(`search-absent-weak:       ${weak.wrongWeak} of ${weak.wrong} wrong first results are weak; ${weak.empty} of ${weak.absent} absent things give no result`);
  console.log(`search-right-weak:        ${weak.rightWeak} of ${weak.right} right first results are weak too`);
  console.log(`search-query (${iconCount}):       median ${queryStats.median} ms, p95 ${queryStats.p95} ms, p99 ${queryStats.p99} ms [target p95 <= 0.5 ms]`);
  console.log(`search-index-build (${iconCount}): median ${buildStats.median} ms, p95 ${buildStats.p95} ms [target median <= 10 ms]`);
  console.log(`search-query-10x (${iconCount10x}):  median ${query10xStats.median} ms, p95 ${query10xStats.p95} ms, p99 ${query10xStats.p99} ms [target p95 <= 2 ms]`);
  console.log(`search.mjs:               ${engineSize.minBytes} B min / ${engineSize.gzBytes} B gzip [target <= 3072 B]`);
  console.log(`semantics.json:           ${dataRaw} B raw / ${dataGzip} B gzip [target <= 95000 B / <= 24576 B]`);

  if (tuningRes.misses.length) {
    console.log(`\nTuning misses (${tuningRes.misses.length}):`);
    for (const m of tuningRes.misses) console.log(`  [${m.kind}] "${m.query}" want=${m.want.join(",")} got=[${m.got.join(", ")}]`);
  }
  if (confRes.misses.length) {
    console.log(`\nConfusion misses (${confRes.misses.length}):`);
    for (const m of confRes.misses) console.log(`  "${m.query}" want ${m.right}(#${m.rightRank}) > ${m.wrong}(#${m.wrongRank}) top5=[${m.top5.join(", ")}]`);
  }
  if (blindRes && blindRes.misses.length) {
    console.log(`\nBlind misses (${blindRes.misses.length}):`);
    for (const m of blindRes.misses) console.log(`  [${m.kind}] "${m.query}" want=${m.want.join(",")} got=[${m.got.join(", ")}]`);
  }

  if (jsonOut) {
    fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
    fs.writeFileSync(jsonOut, JSON.stringify(payload, null, 2) + "\n", "utf8");
  }
}

// The address of a module is its real path, so a checkout that is reached through a link needs the real path here too.
const isMain = fs.existsSync(process.argv[1] ?? "") && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await main();
}
