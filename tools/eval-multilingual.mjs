// Synthetic evaluation only. Usage and metric definitions: test/fixtures/search/zh-evaluation.md
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseConfusionsTsv, parseLines, parseQueryTsv, stem } from "../scripts/search-eval.mjs";
import { createIconSearch } from "../search.mjs";

const fixture = (name) => new URL(`../test/fixtures/search/${name}.tsv`, import.meta.url);
const json = (name) => JSON.parse(readFileSync(new URL(`../${name}.json`, import.meta.url), "utf8"));
const semantics = json("semantics");
const mirrors = new Set(json("icons").filter((icon) => icon.rtl).map((icon) => icon.name));
const baseline = () => createIconSearch(semantics);
const digest = (data) => createHash("sha256").update(JSON.stringify(data)).digest("hex");
const seed = 0x20261225;

// This small evaluation-only equivalence table must not import the pack it measures.
const pairs = `
丟丢 來来 個个 側侧 備备 傳传 儲储 內内 別别 刪删 剛刚 動动 務务 匯汇 區区 員员 單单 嘆叹 圖图 團团
報报 寫写 對对 導导 帳账 幫帮 廢废 張张 彈弹 後后 從从 復复 徹彻 憑凭 應应 戶户 掃扫 擇择 據据 擾扰
數数 斷断 書书 條条 樂乐 標标 機机 檔档 檢检 欄栏 歡欢 歷历 氣气 沒没 淺浅 滾滚 燈灯 狀状 獲获 當当
發发 盤盘 確确 碼码 筆笔 篩筛 簽签 紋纹 紙纸 終终 組组 結结 絕绝 給给 統统 維维 網网 線线 繼继 續续
聯联 脅胁 腦脑 舊旧 號号 裝装 製制 複复 覽览 記记 設设 詞词 詢询 試试 話话 詳详 認认 語语 誤误 說说
調调 請请 證证 讀读 變变 貝贝 貼贴 資资 賬账 贊赞 軟软 載载 輪轮 輸输 轉转 迴回 這这 進进 過过 選选
郵邮 針针 鈴铃 鉛铅 銷销 錄录 錯错 鎖锁 鏡镜 鐺铛 門门 閉闭 開开 間间 閱阅 關关 隊队 隨随 險险 雙双
離离 雲云 電电 頁页 頂顶 順顺 預预 頭头 題题 顯显 風风 飛飞 驗验 點点 齒齿 尋寻 編编 輯辑 陰阴 檯台 麼么 視视 頻频 暫暂 論论 評评 連连 絡络 鍵键 啟启 夾夹 愛爱 換换 曆历 畫画 絨绒 訊讯 護护`;
const simplified = new Map(pairs.trim().split(/\s+/).map((pair) => [...pair]));
const aliases = new Map(Object.entries({
  cfg: "config", configuration: "config", configure: "config", settnigs: "settings", hist: "history",
  msg: "message", err: "error", notif: "notification", notify: "notification", dir: "directory",
  doc: "document", dl: "download", ul: "upload", prev: "previous", del: "delete", rm: "remove",
  img: "image", mic: "microphone", nav: "navigation", cmd: "command", stats: "statistics", sync: "synchronize",
}).map(([abbr, word]) => [stem(abbr), stem(word)]));
const fold = (s) => [...s.normalize("NFKC").toLowerCase()].map((c) => simplified.get(c) ?? c).join("");

function roots(rows) {
  const keys = new Set();
  for (const { query, terms = [] } of rows) {
    const text = fold(query);
    const han = text.replace(/[^\p{Script=Han}]/gu, "").replaceAll("回覆", "回复");
    // Include adjacent Han pairs even when a row author only declared a longer compound.
    for (const [, pair] of han.matchAll(/(?=(\p{Script=Han}{2}))/gu)) keys.add(pair);
    for (const term of terms) {
      assert.ok(term && text.replace(/\s/g, "").includes(fold(term)), `Undeclared spelling: ${term} in ${query}`);
      if (/\p{Script=Han}/u.test(term)) keys.add(fold(term));
    }
    for (const word of text.match(/[a-z]+/g) ?? []) {
      const key = stem(word);
      keys.add(aliases.get(key) ?? key);
    }
  }
  return keys;
}

export function findOverlap(a, b) {
  const excluded = roots(a);
  return [...roots(b)].filter((word) => excluded.has(word)).sort();
}

export function checkSeparation(blind, other) {
  const excluded = roots(blind);
  const shared = [...roots(other)].filter((word) => excluded.has(word)).sort();
  assert.deepEqual(shared, [], `Holdout collision: ${shared.join(", ")}`);
  return excluded.size;
}

function read(name) {
  const rows = parseLines(fixture(`zh-${name}`)).map((line) => {
    const fields = line.split("\t");
    const negative = name.startsWith("unrelated");
    const contrast = name === "confusions";
    assert.equal(fields.length, negative ? 2 : 5, line);
    const [task, query, ids, family, terms] = negative ? [fields[0], fields[1], "-", fields[0], ""]
      : contrast ? [fields[3], fields[0], fields[1], "contrast", ""] : fields;
    assert.ok(task && query && family && (negative || contrast || terms), line);
    const want = ids === "-" ? [] : ids.split(",");
    const rivals = contrast ? fields[2].split(",") : [];
    for (const id of [...want, ...rivals]) assert.ok(Object.hasOwn(semantics.icons, id), line);
    assert.ok(!want.some((id) => rivals.includes(id)), line);
    if (contrast) {
      for (const id of want) assert.equal(fields[4], mirrors.has(id) ? "mirror" : "fixed", line);
    }
    return { task, query, family, want, rivals, terms: terms ? terms.split(",") : [] };
  });
  assert.ok(rows.length && new Set(rows.map((r) => r.query)).size === rows.length, name);
  return rows;
}

function shuffledIndices(n) {
  const order = Array.from({ length: n }, (_, i) => i);
  let state = seed;
  for (let i = n - 1; i > 0; i--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = Math.floor(state / 2 ** 32 * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const idsOf = (matches) => matches.map((m) => m.id);
function verifyBaseline(search) {
  const top = (q) => idsOf(search(q, { limit: 3 }));
  assert.deepEqual(top("search"), ["search", "circle-x", "sliders-horizontal"], "English control");
  assert.deepEqual(top("undo"), ["rotate-ccw"]);
  assert.deepEqual(top("go back"), ["arrow-left", "chevron-left", "corner-up-left"]);
  assert.deepEqual(top("文件 search"), top("search"));
  assert.deepEqual(search("文件 search")[0].matched, ["search"]);
  assert.deepEqual(top("ＡＢＣ"), ["corner-radius", "source-experiment"]);
  assert.deepEqual(search("ＡＢＣ"), search("abc"));
  assert.deepEqual(top("搜索"), []);
}

function controls() {
  verifyBaseline(baseline());
  assert.throws(() => verifyBaseline(() => []), /English control/);
  const data = (query) => [{ query }];
  for (const [a, b] of [
    ["下載", "请下 载"], ["回覆", "回复"], ["搜尋", "搜寻"], ["編輯", "编辑"],
    ["開啟", "开启"], ["資料夾", "资料夹"], ["發送訊息", "发送讯息"],
    ["ＣＯＰＹ", "copies"], ["notif", "notification"], ["notif", "notified"], ["cfg", "configurations"],
  ]) {
    assert.throws(() => checkSeparation(data(a), data(b)), /Holdout collision/);
  }
  // Isolate the two fuzzy matches: ab occurs in 'ab test', arc in the radius objects.
  const mini = (words) => createIconSearch({ schemaVersion: 1, categories: { t: "Test" },
    icons: { test: { category: "t", title: "Test", objects: words } } })("ＡＢＣ");
  assert.equal(mini(["arc"]).length, 1);
  assert.equal(mini(["ab test"]).length, 1);
  assert.deepEqual(mini([]), []);
  const search = baseline();
  const failures = [["ＡＢＣ", []], ["搜索", ["search"]]].map(([query, expected]) => {
    const actual = idsOf(search(query, { limit: 1 }));
    assert.throws(() => assert.deepEqual(actual, expected), { code: "ERR_ASSERTION" });
    return { query, limit: 1, expected, actual };
  });
  return { brokenSearchRejected: true, rootCollisionsRejected: true, fuzzyIsolation: ["abc → arc", "abc → ab"], failures };
}

function observe(search, row) {
  const { query, task, family, want, rivals } = row;
  const response = search(query, { limit: 50 });
  const matches = Array.isArray(response) ? response : response.matches;
  const { status, ambiguous, missing } = response;
  if (status) assert.equal(status === "no-match", !matches.length, `Inconsistent status: ${query}`);
  const ids = idsOf(matches);
  const rank = ids.findIndex((id) => want.includes(id));
  const rival = ids.findIndex((id) => rivals.includes(id));
  const pass = want.length ? rank >= 0 && (rival < 0 || rank < rival) : !ids.length;
  const top3 = matches.slice(0, 3).map(({ id, score, matched, reasons, record, direction }) => {
    const mirror = (direction ?? record?.direction) === "mirror";
    assert.equal(mirror, mirrors.has(id), `Mirror flag: ${query} → ${id}`);
    return { id, score, matched, reasons: reasons ?? { matchedQueryTokens: matched }, mirror };
  });
  const close = matches.length > 1 && matches[0].score - matches[1].score <= 0.05 + Number.EPSILON;
  const partial = /\p{Script=Han}/u.test(query) && top3.length && !top3[0].matched?.some((s) => /\p{Script=Han}/u.test(s));
  const classification = query === "BAR" ? "未验证" : !want.length && !pass ? "已复现缺陷" : want.length && (rank < 0 || partial) ? "能力缺口" : "现有约定";
  const reason = !ids.length ? (want.length ? "no candidate" : "abstained") : partial ? "only Latin matched"
    : fold(query) === "abc" ? "NFKD → abc; one edit to arc and ab" : "see returned evidence";
  return { task, family, query, want, rivals, ids, top3, classification, reason,
    rank: rank + 1, rivalRank: rival + 1, pass, close, status, ambiguous, missing };
}

const rate = (hits, total) => ({ hits, total, pct: total ? +(100 * hits / total).toFixed(2) : null });
function score(rows) {
  const positives = rows.filter((r) => r.want.length);
  const negatives = rows.filter((r) => !r.want.length);
  const count = (fn) => rate(positives.filter(fn).length, positives.length);
  const counts = (key) => Object.fromEntries(Object.entries(Object.groupBy(rows, (r) => r[key])).map(([k, v]) => [k, v.length]));
  return {
    coverage: count((r) => r.ids.length), top1: count((r) => r.rank === 1), top3: count((r) => r.rank > 0 && r.rank <= 3),
    ambiguity: count((r) => r.close), falseRecall: rate(negatives.filter((r) => r.ids.length).length, negatives.length),
    orderOrAbstain: rate(rows.filter((r) => r.pass).length, rows.length),
    classifications: counts("classification"), statuses: rows[0]?.status ? counts("status") : null,
    statusAmbiguity: rows[0]?.status ? count((r) => r.status === "ambiguous") : null,
    missingConcepts: rows[0]?.status ? rate(rows.filter((r) => Array.isArray(r.missing) ? r.missing.length : r.missing).length, rows.length) : null,
  };
}

export function evaluateMultilingual(makeSearch = baseline) {
  const names = ["blind", "probes", "confusions", "unrelated"];
  const fixtureDigest = digest(names.map((name) => readFileSync(fixture(`zh-${name}`), "utf8").replaceAll("\r\n", "\n")));
  assert.equal(fixtureDigest, "ea1e85ec663cb9bdba9d8b10cecb4330bed34bc3e12cc3ac3d5382712fd71447", "Frozen fixtures changed");
  const { blind: rawBlind, probes, confusions, unrelated: rawUnrelated } = Object.fromEntries(names.map((name) => [name, read(name)]));
  // Preserve all raw rows. These spelling families were disclosed before the pack was built.
  const supplemental = rawBlind.filter(({ family, query }) => family === "abbreviation" || /回覆|history|版本/.test(query));
  const blind = rawBlind.filter((row) => !supplemental.includes(row));
  const bar = rawUnrelated.filter((row) => row.query === "BAR");
  const unrelated = rawUnrelated.filter((row) => !bar.includes(row));
  const strictDigest = digest([blind, unrelated].map((rows) => rows.map((row) => row.query)));
  assert.equal(strictDigest, "514c2721cc3149dd974c722105d3014880d041c9994a1cb56575155de1bd7cf4", "Strict split changed");
  assert.ok(blind.length >= 130 && blind.every((r) => r.want.length));
  assert.ok(unrelated.length >= 36 && probes.filter((r) => r.family === "headline").length === 8);
  const tuning = existsSync(fixture("zh-tuning")) ? read("tuning") : [];
  const excludedRoots = checkSeparation(blind, [...probes, ...confusions, ...rawUnrelated, ...supplemental, ...tuning]);
  const hasV2 = existsSync(fixture("zh-blind-v2")) && existsSync(fixture("zh-unrelated-v2"));
  let blindV2 = [];
  let unrelatedV2 = [];
  let v2Separation = null;
  let v2DisjointMask = [];
  if (hasV2) {
    const v2Digest = digest(["blind-v2", "unrelated-v2"].map((name) =>
      readFileSync(fixture(`zh-${name}`), "utf8").replaceAll("\r\n", "\n")));
    assert.equal(v2Digest, "18e705220e56418cc66162b5f63d68330b322bc6b98f00e1ebaf99547822e1f3", "Frozen v2 fixtures changed");
    blindV2 = read("blind-v2");
    unrelatedV2 = read("unrelated-v2");
    assert.ok(blindV2.length >= 130 && blindV2.every((r) => r.want.length));
    assert.ok(unrelatedV2.length >= 36 && unrelatedV2.every((r) => !r.want.length));
    const priorQueries = new Set([...rawBlind, ...probes, ...confusions, ...rawUnrelated].map((r) => r.query));
    const v2All = [...blindV2, ...unrelatedV2];
    assert.equal(new Set(v2All.map((r) => r.query)).size, v2All.length, "Duplicate query between blind-v2 and unrelated-v2");
    const dupes = v2All.map((r) => r.query).filter((q) => priorQueries.has(q));
    assert.deepEqual(dupes, [], `Duplicate v2 query in prior panel: ${dupes.join(", ")}`);
    const v2Roots = checkSeparation(blindV2, unrelatedV2);
    const tuningQueries = new Set(tuning.map((r) => r.query));
    const dupesWithTuning = v2All.map((r) => r.query).filter((q) => tuningQueries.has(q));
    const tuningRootSet = roots(tuning);
    const sharedWithTuning = findOverlap(blindV2, tuning);
    v2DisjointMask = blindV2.map((row) => !tuningQueries.has(row.query) && ![...roots([row])].some((key) => tuningRootSet.has(key)));
    v2Separation = {
      fixtureDigest: v2Digest,
      blindV2Count: blindV2.length,
      unrelatedV2Count: unrelatedV2.length,
      blindV2Roots: v2Roots,
      tuningRows: tuning.length,
      duplicateQueriesWithTuning: dupesWithTuning,
      sharedRootsWithTuning: sharedWithTuning,
      disjointFromTuningCount: v2DisjointMask.filter(Boolean).length,
      disjointFromUnrelatedV2: true,
      duplicateQueriesAcrossStage1Panels: 0,
    };
  }
  const english = ["tuning", "blind"].flatMap((task) => parseQueryTsv(fixture(task)).map(({ query, ids }) =>
    ({ task, query, want: ids, rivals: [], family: "english" })));
  for (const { query, right, wrong } of parseConfusionsTsv(fixture("confusions"))) {
    english.push({ task: "confusions", query, want: [right], rivals: [wrong], family: "english" });
  }
  const reference = baseline();
  const expected = english.map(({ query }) => [query, idsOf(reference(query, { limit: 50 }))]);
  const englishDigest = digest(expected);
  assert.equal(englishDigest, "2e2308b8111dbc6a03bca92a2ec7f6120ecef2605bbae31884d709b544d68c14", "English reference changed");
  const sets = {
    probes, blind, unrelated, confusions, english, supplemental, bar,
    ...(hasV2 ? { blindV2, unrelatedV2 } : {}),
  };
  const all = Object.values(sets).flat();
  const fixed = makeSearch();
  const results = all.map((row) => observe(fixed, row));
  const order = shuffledIndices(all.length);
  const shuffled = makeSearch();
  for (const i of order) assert.deepEqual(observe(shuffled, all[i]), results[i], `Order dependence: ${all[i].query}`);
  const report = {
    synthetic: true, labels: "合成评测，非人工标注", controls: controls(),
    separation: { fixtureDigest, strictDigest, excludedRoots, tuningRows: tuning.length, sharedRoots: 0, ...(v2Separation ? { v2: v2Separation } : {}) },
    determinism: { seed, order, checked: results.length, fixedEqualsShuffled: true },
    englishDigest, englishOrderingRegressions: [], sets: {},
  };
  let offset = 0;
  for (const [name, input] of Object.entries(sets)) {
    const rows = results.slice(offset, offset + input.length);
    offset += input.length;
    const by = (key) => Object.fromEntries(Object.entries(Object.groupBy(rows, (row) => row[key])).map(([k, v]) => [k, score(v)]));
    report.sets[name] = { metrics: score(rows), byTask: by("task"), byFamily: by("family"), rows };
  }
  report.diagnostics = {
    rawBlind: score([...report.sets.blind.rows, ...report.sets.supplemental.rows]),
    rawUnrelated: score([...report.sets.unrelated.rows, ...report.sets.bar.rows]),
    ...(hasV2 ? { blindV2DisjointFromTuning: score(report.sets.blindV2.rows.filter((_, i) => v2DisjointMask[i])) } : {}),
  };
  report.sets.english.rows.forEach(({ query, ids }, i) => {
    if (JSON.stringify(ids) !== JSON.stringify(expected[i][1])) report.englishOrderingRegressions.push({ query, expected: expected[i][1], ids });
  });
  return report;
}

if (existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(evaluateMultilingual(), null, 2));
}
