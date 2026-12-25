#!/usr/bin/env node
// Verifies 100% parity between Node.js and real headless Chromium for search.mjs,
// search-packs.mjs, packs/zh-CN.mjs, and semantics.json across >= 100 queries.
// Usage: node tools/verify-browser-parity.mjs [--out <path>]

import assert from "node:assert/strict"
import { execFileSync, spawn } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import http from "node:http"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import zhCN from "../packs/zh-CN.mjs"
import { createIconSearch } from "../search.mjs"
import { createPackSearch } from "../search-packs.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const read = (rel) => readFileSync(join(ROOT, rel), "utf8")
const semantics = JSON.parse(read("semantics.json"))

function parseArgs(argv) {
  let outPath = null
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--out" || arg.startsWith("--out=")) {
      outPath = arg === "--out" ? argv[++i] : arg.slice("--out=".length)
      if (!outPath) throw new Error("Missing path after --out")
    } else if (arg === "-h" || arg === "--help") {
      console.log("Usage: node tools/verify-browser-parity.mjs [--out <path>]")
      process.exit(0)
    } else {
      throw new Error(`Unknown option: ${arg}`)
    }
  }
  return { outPath }
}

function findChrome() {
  const candidates = [process.env.CHROME, "/usr/bin/google-chrome", "google-chrome", "chromium", "chromium-browser"].filter(Boolean)
  for (const bin of candidates) {
    if (bin.includes("/") && existsSync(bin)) return bin
    try {
      execFileSync(bin, ["--version"], { stdio: "ignore" })
      return bin
    } catch {}
  }
  throw new Error("Headless Chrome not found; install google-chrome/chromium or set CHROME")
}

function parseFixtureQueries(rel, col) {
  return read(rel)
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("\t")[col])
    .filter(Boolean)
}

function buildCases() {
  const seen = new Set()
  const cases = []
  const add = (query, options = undefined, mode = "zh") => {
    const key = JSON.stringify([mode, query, options ?? null])
    if (seen.has(key)) return
    seen.add(key)
    cases.push({ mode, query, options })
  }

  for (const q of parseFixtureQueries("test/fixtures/search/zh-probes.tsv", 1)) add(q)
  for (const q of parseFixtureQueries("test/fixtures/search/zh-confusions.tsv", 0)) add(q)
  for (const q of parseFixtureQueries("test/fixtures/search/zh-tuning.tsv", 1)) add(q)

  const adversarial = [
    // Traditional folding, regional vocabulary, fullwidth, whitespace
    "預覽這份文件", "請幫我瀏覽這個檔案夾並篩選內容", "刪除檔案", "傳送訊息", "儲存草稿",
    "重新整理", "匯出資料夾", "開啟設定", "關閉側邊欄", "切換語言",
    "  返  回\t上\u3000一  页  ", "go   back   按钮", "文件   search", "Ｐｉｎ", "ＡＢＣ", "ＸＹＺ",
    // Negation, resumption with repeated object, alternatives, category filtering
    "不是上传附件而是添加附件", "不搜索附件，要添加附件", "不要上传或下载附件，添加附件",
    "不要上传或下载，只分享", "不是撤销或停止而是返回", "不要移除，取消", "不要附件",
    "附件还是搜索", "搜索还是附件", "添加图片或附件", "保存还是下载草稿", "上传图片或视频", "图片或视频上传",
    "还是删除吧", "暂停还是停止", "停止打印", "撤销和重做",
    // Negative-state phrases & colloquial Chinese idioms
    "不再固定", "解除置顶", "没有网络", "无法联网", "连不上网", "没信号",
    "未选中", "没勾选", "取消勾选", "禁止访问", "不要打扰", "验证失败", "不安全", "不喜欢",
    "有没有搜索图标", "给别人分享链接", "不知道怎么设置", "可不可以下载", "刚才不小心点错了想要撤销一下",
    // IME homophones & typos
    "搜所", "车销", "山除", "反回", "下再", "题醒", "付件", "警高", "保村", "分想",
    "刷心", "关必", "查照", "编缉", "归当", "复至", "锁顶", "评伦", "收臧", "折迭",
    "回附", "设至", "书千", "筛炫", "过虑", "预栏", "统记", "上穿", "取销", "密马",
    // Compound bridging, productive single-character roots, and contrast-page labels
    "删除这个文件", "编辑当前文档", "新建一个文件夹", "打开那个文件夹", "添加这个表情", "移除这个文件",
    "删去", "查寻", "往左翻", "朝右切换", "标星", "改写", "存好", "锁住", "退回", "停掉", "关上", "不是往左而是往右", "别删去",
    "上一个", "下一个", "安全警报", "下载安全警告",
    // Mixed-script noise & English edge cases
    "自行车", "披萨", "咖啡杯", "地铁 ticket", "火星飞船 file", "火星飞船 search", "手机外壳", "存钱罐", "星巴克", "关羽", "上下班", "好看", "问好",
    "pause", "redo", "cancel", "cancel upload",
    "del 文件", "rm", "prev", "warn", "hist", "cfg", "", "   ",
  ]
  for (const q of adversarial) add(q)

  // Option-bearing cases (limit & category)
  add("取消", { limit: 1 })
  add("取消", { category: "status" })
  add("取消", { category: "actions" })
  add("删除还是移除", { category: "actions" })
  add("cancel", { limit: 1 })
  add("cancel", { category: "status" })
  add("返回上一页", { limit: 1 })
  add("delete", { limit: 3, category: "actions" })

  // Unloaded pack parity cases (packs: [])
  for (const q of ["search", "delete", "go back", "cancel", "pause", "warn about a problem", "ＡＢＣ", "搜索"]) {
    add(q, undefined, "unloaded")
  }

  return cases
}

function project(res) {
  return {
    status: res.status,
    matches: res.matches.map(({ id, score, matched, direction, reasons }) => ({
      id,
      score,
      matched,
      direction,
      reasons,
    })),
    ambiguous: res.ambiguous,
    missing: res.missing,
  }
}

function runNode(cases) {
  const base = createIconSearch(semantics)
  const zhFind = createPackSearch(semantics, { search: base, packs: [zhCN] })
  const unloadedFind = createPackSearch(semantics, { search: base, packs: [] })
  return cases.map(({ mode, query, options }) => project((mode === "unloaded" ? unloadedFind : zhFind)(query, options)))
}

const HTML = `<!doctype html>
<meta charset="utf-8">
<title>Search Parity Runner</title>
<script type="module">
try {
  const [{ createIconSearch }, { createPackSearch }, { default: zhCN }, semantics, cases] = await Promise.all([
    import("./search.mjs"),
    import("./search-packs.mjs"),
    import("./packs/zh-CN.mjs"),
    fetch("./semantics.json").then((r) => r.json()),
    fetch("./cases.json").then((r) => r.json()),
  ]);
  const base = createIconSearch(semantics);
  const zhFind = createPackSearch(semantics, { search: base, packs: [zhCN] });
  const unloadedFind = createPackSearch(semantics, { search: base, packs: [] });
  const project = (res) => ({
    status: res.status,
    matches: res.matches.map(({ id, score, matched, direction, reasons }) => ({ id, score, matched, direction, reasons })),
    ambiguous: res.ambiguous,
    missing: res.missing,
  });
  const results = cases.map(({ mode, query, options }) => project((mode === "unloaded" ? unloadedFind : zhFind)(query, options)));
  await fetch("./result", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ userAgent: navigator.userAgent, results }),
  });
} catch (err) {
  await fetch("./error", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: String(err?.stack || err) }),
  });
}
</script>
`

async function runBrowser(cases) {
  const chromeBin = findChrome()
  const files = {
    "/search.mjs": ["text/javascript; charset=utf-8", read("search.mjs")],
    "/search-packs.mjs": ["text/javascript; charset=utf-8", read("search-packs.mjs")],
    "/packs/zh-CN.mjs": ["text/javascript; charset=utf-8", read("packs/zh-CN.mjs")],
    "/semantics.json": ["application/json; charset=utf-8", read("semantics.json")],
    "/cases.json": ["application/json; charset=utf-8", JSON.stringify(cases)],
    "/": ["text/html; charset=utf-8", HTML],
  }

  let resolveDone
  let rejectDone
  const done = new Promise((res, rej) => {
    resolveDone = res
    rejectDone = rej
  })

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || "/").split("?")[0]
    if (req.method === "POST" && (urlPath === "/result" || urlPath === "/error")) {
      let body = ""
      req.setEncoding("utf8")
      req.on("data", (chunk) => (body += chunk))
      req.on("end", () => {
        res.writeHead(200, { "content-type": "text/plain" })
        res.end("ok")
        try {
          const payload = JSON.parse(body)
          if (urlPath === "/error") rejectDone(new Error(`Browser error: ${payload.message}`))
          else resolveDone(payload)
        } catch (err) {
          rejectDone(err)
        }
      })
      return
    }
    const entry = files[urlPath]
    if (!entry) {
      res.writeHead(404)
      res.end("not found")
      return
    }
    res.writeHead(200, { "content-type": entry[0], "cache-control": "no-store" })
    res.end(entry[1])
  })

  await new Promise((res) => server.listen(0, "127.0.0.1", res))
  const { port } = server.address()
  const url = `http://127.0.0.1:${port}/`

  const child = spawn(
    chromeBin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-extensions",
      "--disable-background-networking",
      "--no-first-run",
      url,
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  )

  let stderr = ""
  child.stderr.on("data", (d) => (stderr += d.toString("utf8")))
  child.on("error", (err) => rejectDone(err))

  const timer = setTimeout(() => {
    rejectDone(new Error(`Timed out waiting for headless Chrome after 20s.\n${stderr}`))
  }, 20_000)

  try {
    return await done
  } finally {
    clearTimeout(timer)
    child.kill("SIGTERM")
    await new Promise((res) => server.close(res))
  }
}

async function main() {
  const { outPath } = parseArgs(process.argv.slice(2))
  const cases = buildCases()
  assert.ok(cases.length >= 100, `Expected >= 100 cases, got ${cases.length}`)

  const nodeResults = runNode(cases)
  const { userAgent, results: browserResults } = await runBrowser(cases)
  assert.equal(browserResults.length, nodeResults.length, "Browser result count mismatch")

  const mismatches = []
  for (let i = 0; i < cases.length; i++) {
    try {
      assert.deepEqual(browserResults[i], nodeResults[i])
    } catch {
      mismatches.push({ index: i, case: cases[i], node: nodeResults[i], browser: browserResults[i] })
    }
  }

  const report = {
    synthetic: true,
    nodeVersion: process.version,
    chromeUserAgent: userAgent,
    totalCases: cases.length,
    zhCases: cases.filter((c) => c.mode === "zh").length,
    unloadedCases: cases.filter((c) => c.mode === "unloaded").length,
    exactMatches: cases.length - mismatches.length,
    mismatches: mismatches.length,
    parityPct: Number((((cases.length - mismatches.length) / cases.length) * 100).toFixed(2)),
    statusCounts: {
      match: nodeResults.filter((r) => r.status === "match").length,
      ambiguous: nodeResults.filter((r) => r.status === "ambiguous").length,
      weak: nodeResults.filter((r) => r.status === "weak").length,
      "no-match": nodeResults.filter((r) => r.status === "no-match").length,
    },
    ...(mismatches.length ? { diffSample: mismatches.slice(0, 5) } : {}),
  }

  const json = `${JSON.stringify(report, null, 2)}\n`
  if (outPath) {
    mkdirSync(dirname(resolve(outPath)), { recursive: true })
    writeFileSync(outPath, json, "utf8")
  }
  process.stdout.write(json)

  if (mismatches.length > 0) {
    process.stderr.write(`Browser parity FAILED: ${mismatches.length}/${cases.length} mismatches\n`)
    process.exit(1)
  }
}

main().catch((err) => {
  console.error(err?.stack || String(err))
  process.exit(1)
})
