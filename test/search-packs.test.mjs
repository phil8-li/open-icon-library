import contract from "./fixtures/contract-0.1.0.json" with { type: "json" }
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { createIconSearch } from "../search.mjs"
import zhCN from "../packs/zh-CN.mjs"
import { createPackSearch } from "../search-packs.mjs"

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8")
const semantics = JSON.parse(read("semantics.json"))
const icons = JSON.parse(read("icons.json"))
const search = createIconSearch(semantics)
const rows = (file) => read(`test/fixtures/search/${file}`).split(/\r?\n/).filter((line) => line && !line.startsWith("#")).map((line) => line.split("\t"))
const ids = (result) => result.matches.map((match) => match.id)

// A small pack, so that these tests check the engine and not the words of a language.
const small = () => ({
  schemaVersion: 1,
  locale: "zh-test",
  fold: "刪删",
  action: { 删除: "trash-2", 移除: "minus-circle x", 返回: "arrow-left chevron-left", 撤销: "rotate-ccw", 保存: "save", 发送: "paper-plane paper-plane-filled", 上传: "upload-cloud", 搜索: "search", 停止: "circle-stop square", 数据图: "source-visualization bar-chart-3" },
  light: { 添加: "plus square-plus", 打开: "external-link" },
  object: { 附件: "paperclip", 文件: "file file-text", 图片: "image", 文件夹: "folder", 上一页: "arrow-left chevron-left", 铃铛: "bell" },
  choice: { 取消: "x circle-stop rotate-ccw", 图表: "source-visualization bar-chart-3" },
  missing: { 暂停: "circle-stop play", 打印: "" },
  alias: { 撤消: "撤销", 去掉: "移除", pause: "暂停", cancel: "取消" },
  abbreviation: { del: "delete" },
  skip: ["的", "请"],
  negate: ["不", "不要", "不是"],
  resume: ["是", "而是", "只", "要"],
  either: ["还是", "或", "/"],
})
const make = (...packs) => createPackSearch(semantics, { search, packs })
const find = make(small())
const zh = make(zhCN)

test("without a pack the rows, scores and order are those of the English search", () => {
  const packs = []
  const none = createPackSearch(semantics, { search, packs })
  const bare = createPackSearch(semantics, { search })
  packs.push(small()) // Loading happens once, when the function is built.
  const queries = ["tuning.tsv", "blind.tsv", "confusions.tsv", "absent.txt"].flatMap((file) => rows(file).map(([query]) => query))
  assert.ok(queries.length > 600)
  for (const query of [...queries, "", "the", "删除", "ＡＢＣ", undefined, 7]) {
    for (const options of [undefined, { limit: 3 }, { category: "actions", limit: 50 }]) {
      const expected = search(query, options)
      for (const unloaded of [none, bare]) {
        const { status, matches, ambiguous, missing } = unloaded(query, options)
        assert.deepEqual(matches.map(({ id, score, matched, record }) => ({ id, score, matched, record })), expected)
        assert.equal(status, !expected.length ? "no-match" : expected[0].score < 0.5 ? "weak" : "match")
        assert.deepEqual([ambiguous, missing], [[], []])
      }
    }
  }
})

test("limit and category behave as in the English search", () => {
  for (const limit of [undefined, null, 0, -4, 1, 2.9, 7, 50, 900, Infinity, NaN, "3", "many", {}, Symbol("limit")]) {
    for (const query of ["delete a file", "arrow"]) assert.equal(find(query, { limit }).matches.length, search(query, { limit }).length, `${query}, ${String(limit)}`)
    assert.ok(find("取消", { limit }).matches.length >= 1)
  }
  assert.deepEqual(ids(find("取消", { limit: 1 })), ["circle-stop"])
  assert.deepEqual(find("取消", { limit: 1 }).ambiguous, ["circle-stop", "rotate-ccw", "x"], "the open question stays complete")
  assert.deepEqual(ids(find("取消", { category: "status" })), ["circle-stop"])
  for (const query of ["删除", "delete", "", undefined]) {
    assert.throws(() => find(query, { category: "nope" }), (error) => error.code === "ICON_CATEGORY_UNKNOWN" && error.message.startsWith("ICON_CATEGORY_UNKNOWN: "))
  }
})

test("a verb leads, and a thing never changes its first icon", () => {
  assert.deepEqual(ids(find("移除文件")), ["minus-circle", "file-x-2", "x"])
  assert.equal(ids(find("文件删除"))[0], "trash-2")
  assert.equal(ids(find("返回上一页"))[0], "arrow-left")
  for (const [verb, value] of Object.entries(small().action)) {
    for (const thing of Object.keys(small().object)) {
      const [first] = find(verb + thing).matches
      assert.equal(first.id, value.split(" ")[0], verb + thing)
      assert.ok(first.score > 0.5 && first.score <= 1)
    }
  }
  // Even when a helper matches only the secondary icon (alphabetically earlier too), primary strictly wins for direct, alias, and abbreviation leads.
  const sec = make({
    schemaVersion: 1,
    locale: "zh-sec",
    action: { 甲: "trash-2 bell" },
    object: { 乙: "bell" },
    alias: { 丙: "甲" },
    abbreviation: { dd: "delete" },
  })
  for (const query of ["甲乙", "丙乙", "dd 乙"]) {
    const res = sec(query)
    assert.equal(res.status, "match", query)
    assert.equal(ids(res)[0], "trash-2", query)
    assert.ok(res.matches[0].score - (res.matches[1]?.score ?? 0) >= 0.02, query)
  }
})

test("a light verb leaves the lead to the thing", () => {
  assert.deepEqual(ids(find("添加附件")), ["paperclip"])
  assert.deepEqual(ids(find("附件添加")), ["paperclip"])
  assert.equal(ids(find("添加"))[0], "plus")
  assert.equal(ids(find("打开并删除文件"))[0], "trash-2")
  assert.equal(find("添加嘉").status, "weak", "the thing is unknown")
})

test("the last thing leads without a verb, and an unknown ending makes another thing of it", () => {
  assert.equal(ids(find("图片文件夹"))[0], "folder")
  assert.equal(ids(find("旧文件夹"))[0], "folder")
  assert.equal(find("图片框架").status, "no-match")
})

test("negation excludes a term until the sentence turns", () => {
  for (const query of ["不删除文件", "不发送", "不要删除", "不要附件", "不要“删除”", "不 要 删 除", "不要删除或移除", "不要delete", "不要取消"]) assert.deepEqual([find(query).status, ids(find(query))], ["no-match", []], query)
  for (const [query, id] of [
    ["不是返回而是撤销", "rotate-ccw"], ["不是删除是移除", "minus-circle"], ["不要删除，保存", "save"],
    ["不要删除或移除，只保存", "save"], ["不是撤销或停止而是返回", "arrow-left"], ["不要暂停，停止", "circle-stop"],
    ["不是上传附件而是添加附件", "paperclip"], ["不搜索附件，要添加附件", "paperclip"],
    ["不要上传或删除附件，添加附件", "paperclip"], ["不是删除文件而是保存文件", "save"],
  ]) assert.deepEqual([find(query).status, ids(find(query))[0]], ["match", id], query)
  assert.deepEqual([zh("不要上传或下载附件，添加附件").status, ids(zh("不要上传或下载附件，添加附件"))[0]], ["match", "paperclip"])
  // The other icons of a negated term stay out as well, unless another term leads to them.
  assert.ok(!ids(find("不要移除，取消")).includes("minus-circle"))
  assert.ok(ids(find("不要移除，取消")).includes("x"))
  // Negating a choice secondary order does not depend on position inside choice.
  assert.ok(ids(zh("不要移除，取消")).includes("x"))
})

test("an alternative stays open", () => {
  for (const [query, open] of [
    ["删除还是移除", ["minus-circle", "trash-2"]], ["返回或撤销", ["arrow-left", "rotate-ccw"]], ["返回/撤销", ["arrow-left", "rotate-ccw"]],
    ["保存还是删除文件", ["save", "trash-2"]], ["打开图片还是删除图片", ["image", "trash-2"]], ["文件夹或图片", ["folder", "image"]],
    ["保存或取消", ["circle-stop", "rotate-ccw", "save", "x"]], ["delete 或 remove", ["minus-circle", "trash-2"]],
    ["附件还是搜索", ["paperclip", "search"]], ["搜索还是附件", ["paperclip", "search"]],
    ["添加图片或附件", ["image", "paperclip"]],
  ]) {
    const result = find(query)
    assert.equal(result.status, "ambiguous", query)
    assert.deepEqual([...result.ambiguous].sort(), open, query)
    for (const id of open) assert.ok(ids(result).includes(id), query)
  }
  // A category filter that drops one clause's primary must not leave a low-scoring secondary as ambiguous against a 1.00 winner.
  const filtered = find("删除还是移除", { category: "actions" })
  assert.equal(filtered.status, "match")
  assert.deepEqual(filtered.ambiguous, [])
  assert.equal(ids(filtered)[0], "trash-2")
  // An English choice alias with tied top rows flags ambiguous while preserving English rows and order.
  const cancel = find("cancel")
  assert.equal(cancel.status, "ambiguous")
  assert.deepEqual(cancel.ambiguous, ["circle-stop", "circle-x", "x"])
  assert.deepEqual(ids(cancel), search("cancel").map((match) => match.id))
  assert.equal(find("cancel upload").status, "match")
  // One verb for two things is one request, and so is one icon on both sides.
  assert.deepEqual([find("发送图片或文件").status, ids(find("发送图片或文件"))[0]], ["match", "paper-plane"])
  assert.deepEqual([find("图片或文件发送").status, ids(find("图片或文件发送"))[0]], ["match", "paper-plane"])
  assert.deepEqual([find("撤销或撤消").status, ids(find("撤销或撤消"))], ["match", ["rotate-ccw"]])
  assert.equal(find("还是删除").status, "match")
})

test("whitespace normalization, colloquial fillers, and mixed-script noise behave predictably", () => {
  assert.deepEqual(ids(find("  返  回\t上\u3000一  页  ")), ids(find("返回上一页")))
  assert.equal(ids(find("go   back   按钮"))[0], "arrow-left")
  assert.equal(ids(find("文件   search"))[0], "search")
  // Long colloquial sentences around a clear action stay matched, while unknown suffixes on objects still abstain.
  assert.deepEqual([find("我刚刚点错了想赶紧撤销刚才做的改动").status, ids(find("我刚刚点错了想赶紧撤销刚才做的改动"))[0]], ["match", "rotate-ccw"])
  assert.equal(find("手机外壳").status, "no-match")
  // Unknown Han prefix + non-action English noun drops to no-match; known Han + English or English action still matches.
  assert.deepEqual([find("火星飞船 file").status, ids(find("火星飞船 file"))], ["no-match", []])
  assert.deepEqual([find("火星飞船 search").status, ids(find("火星飞船 search"))[0]], ["match", "search"])
})

test("a concept without an icon is named, and never answered in silence", () => {
  const nearest = ["circle-stop", "play"]
  assert.deepEqual(find("暂停"), { status: "no-match", matches: [], ambiguous: [], missing: [{ term: "暂停", nearest }] })
  assert.deepEqual(find("暂停文件").matches, [])
  assert.deepEqual(find("打开打印").matches, [])
  const stop = find("停止打印")
  assert.deepEqual([stop.status, ids(stop)[0], stop.missing], ["weak", "circle-stop", [{ term: "打印", nearest: [] }]])
  const either = find("暂停还是停止")
  assert.deepEqual([either.status, ids(either)[0], either.missing.length], ["weak", "circle-stop", 1])
  // The rows of an English word stay, and the status says that they do not fit.
  const english = find("pause")
  assert.deepEqual(ids(english), search("pause").map((match) => match.id))
  assert.deepEqual([english.status, english.missing], ["weak", [{ term: "暂停", nearest }]])
})

test("reasons tell a direct word from an alias, an abbreviation and an English word", () => {
  const first = (query) => find(query).matches[0]
  assert.deepEqual(first("撤销").reasons, [{ kind: "action", term: "撤销" }])
  assert.deepEqual(first("撤消").reasons, [{ kind: "action", term: "撤销", from: "撤消", via: "alias" }])
  assert.deepEqual(first("undo 文件").reasons, [{ kind: "action", term: "撤销", from: "undo", via: "english" }])
  assert.deepEqual(first("del 文件").reasons, [{ kind: "action", term: "删除", from: "del", via: "abbreviation" }])
  assert.deepEqual(first("添加附件").reasons, [{ kind: "object", term: "附件" }])
  assert.deepEqual(first("取消").reasons, [{ kind: "choice", term: "取消" }])
  assert.deepEqual(first("undo").reasons, [{ kind: "english", term: "undo" }])
  assert.deepEqual(first("del").reasons, [{ kind: "english", term: "delete", from: "del", via: "abbreviation" }])
  assert.deepEqual(first("返回上一页").reasons.map((reason) => reason.term), ["返回", "上一页"])
  assert.ok(first("撤销").score > first("撤消").score && first("撤消").score > first("del 图标的").score)
})

test("word order does not matter between two languages, and the first verb leads", () => {
  for (const [query, id] of [["文件 delete", "trash-2"], ["delete 文件", "trash-2"], ["undo 删除", "rotate-ccw"], ["删除 undo", "trash-2"], ["go back 文件", "arrow-left"], ["下 PDF 删除", "trash-2"]]) {
    assert.equal(ids(find(query))[0], id, query)
  }
})

test("equal scores put an icon without sameAs first, then follow the code points", () => {
  assert.deepEqual(ids(find("图表")), ["bar-chart-3", "source-visualization"])
  assert.deepEqual(find("图表").ambiguous, ["bar-chart-3", "source-visualization"])
  assert.deepEqual(ids(find("数据图"))[0], "source-visualization", "the order of a pack is not a tie")
  assert.deepEqual(ids(find("取消")), ["circle-stop", "rotate-ccw", "x"])
})

test("a short Latin word that matched only by a changed letter gives nothing", () => {
  for (const query of ["ＡＢＣ", "abc", "ABC"]) {
    assert.ok(search(query).length > 0, "the English search has this row")
    assert.deepEqual([find(query).status, ids(find(query))], ["no-match", []])
  }
  for (const query of ["pin", "up", "Ｐｉｎ", "mic", "serach"]) assert.deepEqual(ids(find(query)), search(query).map((match) => match.id), query)
})

test("words that an app added to the data still work", () => {
  const own = structuredClone(semantics)
  own.icons.kite = { title: "Kite", category: "tools", objects: ["风筝", "дом"], direction: "mirror" }
  const mine = createPackSearch(own, { search: createIconSearch(own), packs: [{ ...small(), action: { ...small().action, 放飞: "kite" } }] })
  for (const query of ["风筝", "дом", "kite", "放飞"]) {
    assert.equal(ids(mine(query))[0], "kite", query)
    assert.equal(mine(query).matches[0].direction, "mirror")
  }
})

test("direction matches each record and the 27 original directional icons", () => {
  const all = Object.fromEntries(icons.map(({ name }) => [`甲${String.fromCharCode(0x5000 + icons.findIndex((icon) => icon.name === name))}`, name]))
  const every = make({ schemaVersion: 1, locale: "all", action: all })
  const mirrored = Object.entries(all).flatMap(([term, name]) => {
    const [match] = every(term).matches
    assert.equal(match.id, name)
    return match.direction === "mirror" ? [name] : assert.equal(match.direction, "keep") ?? []
  })
  assert.deepEqual(mirrored, icons.filter((icon) => icon.rtl).map((icon) => icon.name))
  assert.deepEqual(mirrored.filter(id => contract.ids.includes(id)), contract.rtlMirrored)
})

test("a pack that is wrong fails when the search is built, with a code and a fix", () => {
  const refuse = (code, change, text) => {
    const pack = typeof change === "function" ? change(small()) ?? null : { ...small(), ...change }
    assert.throws(() => make(pack), (error) => {
      assert.equal(error.code, code, `${JSON.stringify(change)}: ${error.message}`)
      assert.ok(error.message.startsWith(`${code}: `))
      if (text) assert.ok(error.message.includes(text), error.message)
      return true
    })
  }
  for (const version of [undefined, 0, 2, "1"]) refuse("ICON_PACK_VERSION", { schemaVersion: version })
  for (const pack of [null, 5, "zh", [], { default: small() }]) refuse("ICON_PACK_VERSION", () => pack)
  refuse("ICON_PACK_INVALID", { locale: "" }, "locale")
  refuse("ICON_PACK_INVALID", { locale: "  " }, "locale")
  refuse("ICON_PACK_INVALID", { locale: 5 }, "locale")
  refuse("ICON_PACK_INVALID", { locale: Object.create(null) }, "locale")
  refuse("ICON_PACK_INVALID", { locale: Symbol("zh") }, "locale")
  for (const fold of ["刪", "刪删銷", 5, null, {}, []]) refuse("ICON_PACK_INVALID", { fold }, "pairs")
  for (const field of ["action", "light", "object", "choice", "missing"]) {
    refuse("ICON_PACK_INVALID", { [field]: { 甲: "bell bell" } }, "twice")
    refuse("ICON_PACK_INVALID", { [field]: { 甲: "bell nope" } }, '"nope"')
    refuse("ICON_PACK_INVALID", { [field]: { 甲: "constructor" } }, '"constructor"')
    for (const value of [["bell"], 5, null, undefined]) refuse("ICON_PACK_INVALID", { [field]: { 甲: value } }, "must have a string")
    for (const value of [["甲"], "bell", 5, null]) refuse("ICON_PACK_INVALID", { [field]: value }, "must be an object")
    refuse("ICON_PACK_INVALID", { [field]: { "": "bell" } }, "empty term")
    refuse("ICON_PACK_INVALID", { [field]: { " ": "bell" } }, "empty term")
  }
  for (const field of ["action", "light", "object", "choice"]) refuse("ICON_PACK_INVALID", { [field]: { 甲: " " } }, "names no icon")
  for (const field of ["skip", "negate", "resume", "either"]) {
    for (const value of ["不", 5, null, { 不: 1 }]) refuse("ICON_PACK_INVALID", { [field]: value }, "must be an array")
    for (const value of [[""], [5], [null], [["不"]], [undefined]]) refuse("ICON_PACK_INVALID", { [field]: value }, "empty term")
  }
  for (const key of ["刪去", "Bell", "Ｂ", " 甲", "甲 ", "甲 乙"]) refuse("ICON_PACK_INVALID", { object: { [key]: "bell" } }, "no query can reach")
  refuse("ICON_PACK_INVALID", { object: { 删除: "bell" } }, "stands twice")
  refuse("ICON_PACK_INVALID", { alias: null }, "must be an object")
  refuse("ICON_PACK_INVALID", { root: null }, "must be an object")
  refuse("ICON_PACK_INVALID", { root: { 删掉: "trash-2" } }, "single Han character")
  refuse("ICON_PACK_INVALID", { root: { a: "bell" } }, "single Han character")
  refuse("ICON_PACK_INVALID", { root: { 刪: "trash-2" } }, "no query can reach")
  refuse("ICON_PACK_INVALID", { root: { 删: "trash-2 trash-2" } }, "twice")
  refuse("ICON_PACK_INVALID", { root: { 删: "nope" } }, '"nope"')
  refuse("ICON_PACK_INVALID", { root: { 删: "" } }, "names no icon")
  refuse("ICON_PACK_INVALID", { root: { 的: "bell" } }, "stands twice")
  refuse("ICON_PACK_INVALID", { alias: { 甲: "乙" } }, "not a term")
  refuse("ICON_PACK_INVALID", { alias: { 甲: "不" } }, "not a term")
  refuse("ICON_PACK_INVALID", { alias: { 甲: "乙", 乙: "删除" } }, "not a term")
  refuse("ICON_PACK_INVALID", { alias: { 删除: "移除" } }, "stands twice")
  refuse("ICON_PACK_INVALID", { alias: { 甲: 5 } }, "must have a string")
  refuse("ICON_PACK_INVALID", { abbreviation: null }, "must be an object")
  refuse("ICON_PACK_INVALID", { fold: "dk", abbreviation: { dl: "download" } }, "no query can reach")
  for (const abbreviation of [{ "": "delete" }, { DEL: "delete" }, { 删: "delete" }, { "d l": "delete" }, { del: "" }, { del: 5 }, { del: "下载" }, { del: "Delete" }, { del: "go  back" }, { del: "delete!" }]) refuse("ICON_PACK_INVALID", { abbreviation })
  for (const options of [undefined, null, {}, { search: 5 }, { search, packs: null }, { search, packs: small() }]) assert.throws(() => createPackSearch(semantics, options), { code: "ICON_PACK_INVALID" })
  assert.throws(() => createPackSearch(null, { search }), { code: "ICON_PACK_INVALID" })
})

test("a later change of a pack, of the data or of a result has no effect on the next search", () => {
  const data = structuredClone(semantics)
  const pack = small()
  const packs = [pack]
  const mine = createPackSearch(data, { search: createIconSearch(data), packs })
  const queries = ["删除", "删除还是移除", "暂停", "停止打印", "返回上一页", "pause", "不要删除", "del", "刪除"]
  const before = JSON.stringify(queries.map((query) => mine(query)))
  for (const result of queries.map((query) => mine(query))) {
    for (const gap of result.missing) gap.nearest.push("bug")
    for (const match of result.matches) {
      match.reasons.length = 0
      match.matched.push("bug")
    }
    result.matches.length = result.ambiguous.length = result.missing.length = 0
  }
  for (const value of Object.values(pack)) if (typeof value === "object") for (const key of Object.keys(value)) delete value[key]
  pack.fold = ""
  packs.length = 0
  for (const id of ["trash-2", "minus-circle"]) delete data.icons[id]
  assert.equal(JSON.stringify(queries.map((query) => mine(query))), before)
  const frozen = small()
  for (const value of Object.values(frozen)) Object.freeze(value)
  assert.equal(ids(make(Object.freeze(frozen))("删除"))[0], "trash-2")
})

test("two packs work together, and the first one wins", () => {
  const second = { schemaVersion: 1, locale: "zh-other", action: { 删除: "bell", 刪去: "archive" }, alias: { 丢掉: "删除" } }
  const both = make(small(), second)
  assert.equal(ids(both("删除"))[0], "trash-2")
  assert.equal(ids(both("丢掉"))[0], "trash-2", "an alias can name a term of the pack before it")
  assert.equal(ids(both("刪去"))[0], "archive", "the fold of one pack does not hide a term of another")
  assert.equal(ids(make(second, small())("刪除"))[0], "bell")
})

test("any mix of control words and terms gives a consistent answer", () => {
  let seed = 0x20261225
  const random = (n) => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) % n
  }
  const pack = small()
  const parts = [
    ...["action", "light", "object", "choice", "missing", "alias"].flatMap((field) => Object.keys(pack[field])),
    ...pack.skip, ...pack.negate, ...pack.resume, ...pack.either, ...pack.negate, ...pack.either,
    "，", "。", " ", "\n", "“", "(", "猫", "del", "delete", "abc", "go back", "7", "ａ", "\ud842", "𠮷", "ﷺ", "が", "__proto__", "İ",
  ]
  const again = make(small())
  const known = new Set(icons.map((icon) => icon.name))
  const seen = new Set()
  for (let round = 0; round < 20000; round++) {
    const query = Array.from({ length: 1 + random(8) }, () => parts[random(parts.length)]).join("")
    const { status, matches, ambiguous, missing } = find(query, { limit: 50 })
    const label = JSON.stringify(query)
    seen.add(status)
    assert.equal(status === "no-match", matches.length === 0, label)
    assert.equal(status === "ambiguous", ambiguous.length > 1, label)
    if (status === "match") assert.ok(missing.length === 0 && matches[0].score >= 0.5, label)
    assert.equal(new Set(ids({ matches })).size, matches.length, label)
    for (const id of ambiguous) assert.ok(ids({ matches }).includes(id), label)
    for (const [i, match] of matches.entries()) {
      assert.ok(known.has(match.id) && match.score > 0 && match.score <= 1, `${label}: ${match.id} ${match.score}`)
      assert.ok(i === 0 || matches[i - 1].score >= match.score, label)
      assert.ok(match.reasons.length > 0 && match.matched.length > 0, label)
    }
    if (round % 10 === 0) assert.deepEqual(again(query, { limit: 50 }), { status, matches, ambiguous, missing }, label)
  }
  assert.deepEqual([...seen].sort(), ["ambiguous", "match", "no-match", "weak"])
})

test("a request of 100 KB takes at most 5 ms", () => {
  for (const part of ["删除文件", "a 删 ", "go ba 删 ", "ﷺ删", "search ", "不要删除或"]) {
    const query = part.repeat(Math.ceil(100_000 / Buffer.byteLength(part)))
    const times = Array.from({ length: 25 }, () => {
      const start = performance.now()
      find(query)
      return performance.now() - start
    }).sort((a, b) => a - b)
    assert.ok(times[5] <= 5, `${part}: ${times[5].toFixed(2)} ms`) // A low rank, because another process can stop any run.
  }
})

test("every term, alias and icon of the zh-CN pack is reachable", () => {
  const seen = new Set()
  for (const kind of ["action", "light", "object", "choice"]) {
    for (const [term, value] of Object.entries(zhCN[kind])) {
      const { status, matches } = zh(term, { limit: 50 })
      assert.deepEqual([status, matches.map((match) => match.id)[0]], kind === "choice" ? ["ambiguous", value.split(" ")[0]] : ["match", value.split(" ")[0]], term)
      for (const { id } of matches) seen.add(id)
    }
  }
  assert.deepEqual(icons.map((icon) => icon.name).filter((name) => !seen.has(name)), [])
  for (const [term, nearest] of Object.entries(zhCN.missing)) assert.deepEqual(zh(term), { status: "no-match", matches: [], ambiguous: [], missing: [{ term, nearest: nearest.split(" ").filter(Boolean) }] })
  for (const [from, to] of Object.entries(zhCN.alias)) {
    if (/^[a-z]/.test(from)) continue
    const [typed, meant] = [zh(from), zh(to)]
    assert.deepEqual([typed.status, ids(typed), typed.missing], [meant.status, ids(meant), meant.missing], from)
  }
  // The tables are text, so a word that stands twice in one of them would hide the first one.
  const source = read("packs/zh-CN.mjs")
  for (const [, name, table] of source.matchAll(/(\w+): words\(`\n([^`]*)`\)/g)) {
    assert.equal(table.trim().split("\n").flatMap((line) => line.split(":")[1].trim().split(" ")).length, Object.keys(zhCN[name]).length, name)
  }
})

test("multi-span compound bridging resolves verb + object pairs with intervening words", () => {
  for (const [query, first, expectedInTop2] of [
    ["删除这个文件", "trash-2", "file-x-2"],
    ["编辑当前文档", "pencil", "file-pen"],
    ["新建一个文件夹", "folder-plus", "folder"],
    ["打开那个文件夹", "folder-open", "folder"],
    ["添加这个表情", "smile-plus", "smile"],
    ["移除这个文件", "minus-circle", "file-x-2"],
  ]) {
    const res = zh(query)
    assert.equal(res.status, "match", query)
    assert.equal(ids(res)[0], first, `${query}: got ${ids(res).join(",")}`)
    assert.ok(ids(res).slice(0, 2).includes(expectedInTop2), `${query}: expected ${expectedInTop2} in top 2, got ${ids(res).join(",")}`)
  }
})

test("single-character root fallback handles productive Chinese variations and rejects unrelated noise", () => {
  for (const [query, wantIds, wantKind] of [
    ["删去", ["trash-2"], "root"],
    ["查寻", ["search"], "root"],
    ["往左翻", ["arrow-left", "chevron-left"], "root"],
    ["朝右切换", ["arrow-right", "chevron-right"], "root"],
    ["标星", ["star"], "root"],
    ["改写", ["pencil"], "root"],
    ["存好", ["save"], "root"],
    ["锁住", ["lock"], "root"],
    ["退回", ["arrow-left"], "action"],
    ["停掉", ["circle-stop"], "root"],
    ["关上", ["x"], "action"],
    ["不是往左而是往右", ["arrow-right"], "root"],
  ]) {
    const res = zh(query)
    assert.equal(res.status, "match", `${query}: ${res.status}`)
    assert.ok(wantIds.includes(ids(res)[0]), `${query}: got ${ids(res)[0]}`)
    assert.equal(res.matches[0].reasons[0].kind, wantKind, query)
  }
  for (const noiseQuery of [
    "自行车", "披萨", "手机壳", "太阳能板", "充电电池", "咖啡杯", "耳机",
    "地铁 ticket", "火星飞船 file", "存钱罐", "星巴克", "关羽", "上下班", "好看", "问好", "别删去",
  ]) {
    assert.deepEqual([zh(noiseQuery).status, ids(zh(noiseQuery))], ["no-match", []], noiseQuery)
  }
})

test("broad single-term headline words backfill Top 3 related neighbors while multi-span phrases stay precise", () => {
  for (const [word, topId] of [
    ["搜索", "search"], ["提醒", "bell"], ["撤销", "rotate-ccw"], ["附件", "paperclip"],
    ["返回", "arrow-left"], ["下载", "mac-app-download"], ["警告", "triangle-alert"], ["重试", "refresh-cw"],
  ]) {
    const res = zh(word)
    assert.equal(res.status, "match", word)
    assert.equal(res.matches.length, 3, `${word}: expected 3 matches, got ${res.matches.length}`)
    assert.equal(res.matches[0].id, topId, word)
    const related = res.matches.filter((m) => m.reasons[0]?.kind === "related")
    assert.ok(related.length >= 1, `${word}: expected related backfill`)
    for (const r of related) {
      assert.ok(r.score <= res.matches[0].score * 0.62, `${word}: related score ${r.score} too high`)
      assert.deepEqual(r.reasons, [{ kind: "related", term: word, via: "english" }])
    }
    assert.equal(zh(word, { limit: 1 }).matches.length, 1, `${word}: limit 1 respected`)
  }
  // Qualified multi-span phrases do not trigger broad backfill.
  assert.deepEqual(ids(zh("撤销编辑")), ["rotate-ccw"])
  // Contrast-page alignment terms resolve cleanly.
  for (const [q, id] of [["上一个", "arrow-left"], ["下一个", "arrow-right"], ["安全警报", "shield-alert"], ["下载安全警告", "download-shield"]]) {
    assert.equal(ids(zh(q))[0], id, q)
  }
})

test("each fold of the zh-CN pack is clean and non-chained, and traditional text finds the same icons", () => {
  const pairs = Array.from(zhCN.fold.matchAll(/(.)(.)/gu), ([, from, to]) => [from, to])
  const words = ["action", "light", "object", "choice", "missing", "root", "alias"].flatMap((field) => Object.keys(zhCN[field]))
  const used = new Set([...words, ...zhCN.skip, ...zhCN.negate, ...zhCN.resume, ...zhCN.either].join(""))
  const sources = new Set(pairs.map(([from]) => from))
  assert.ok(pairs.length >= 450, `expected >= 450 Traditional->Simplified pairs, got ${pairs.length}`)
  assert.equal(sources.size, pairs.length, "duplicate source character in fold")
  assert.deepEqual(pairs.filter(([from, to]) => from === to || used.has(from) || sources.has(to)), [])
  const back = new Map(pairs.map(([from, to]) => [to, from]))
  for (const word of words) if (!Object.hasOwn(zhCN.root, word)) assert.deepEqual(zh([...word].map((c) => back.get(c) ?? c).join("")), zh(word), word)
})

test("hardened zh-CN negative-state phrases, colloquial fillers, and IME homophones resolve cleanly", () => {
  for (const [query, id] of [
    ["不再固定", "pin-off"], ["不再置顶", "pin-off"], ["解除固定", "pin-off"], ["解除置顶", "pin-off"],
    ["没有网络", "wifi-off"], ["无法联网", "wifi-off"], ["连不上网", "wifi-off"], ["断网了", "wifi-off"], ["没信号", "wifi-off"], ["离线状态", "wifi-off"],
    ["未选中", "square"], ["没选中", "square"], ["未勾选", "square"], ["没勾选", "square"], ["取消勾选", "square"], ["未完成", "square"],
    ["禁止访问", "minus-circle"], ["不允许", "minus-circle"], ["不要打扰", "minus-circle"], ["免打扰", "minus-circle"], ["拒收", "minus-circle"], ["拉黑", "minus-circle"], ["屏蔽消息", "minus-circle"],
    ["不通过", "circle-x"], ["未通过", "circle-x"], ["验证失败", "circle-x"], ["校验失败", "circle-x"], ["操作失败", "circle-x"], ["出错了", "circle-x"], ["无效", "circle-x"],
    ["不安全", "shield-alert"], ["有风险", "shield-alert"], ["存在漏洞", "shield-alert"], ["危险警告", "shield-alert"],
    ["不喜欢", "thumbs-down"], ["不赞同", "thumbs-down"], ["反对", "thumbs-down"],
    ["搜素", "search"], ["搜所", "search"], ["车销", "rotate-ccw"], ["山除", "trash-2"], ["反回", "arrow-left"], ["下再", "mac-app-download"],
    ["题醒", "bell"], ["提行", "bell"], ["付件", "paperclip"], ["警高", "triangle-alert"], ["保村", "save"], ["分想", "share"],
    ["刷心", "refresh-cw"], ["关必", "x"], ["查照", "search"], ["检素", "search"], ["编缉", "pencil"], ["归当", "archive"],
    ["复至", "copy"], ["锁顶", "lock"], ["评伦", "message-circle"], ["收臧", "star"], ["导处", "share"], ["折迭", "disclosure-caret"],
    ["展楷", "chevron-down"], ["回附", "corner-up-left"], ["历时", "history"], ["设至", "settings"], ["标计", "flag"], ["书千", "bookmark"],
    ["筛炫", "sliders-horizontal"], ["过虑", "sliders-horizontal"], ["预栏", "eye"], ["统记", "bar-chart-3"], ["上穿", "upload-cloud"],
    ["移出", "minus-circle"], ["置定", "pin"], ["链节", "link-2"], ["通之", "bell"], ["帮住", "circle-help"], ["密马", "lock"],
    ["请问在哪里可以帮我搜素一条消息", "search"], ["刚才不小心点错了想要撤销一下", "rotate-ccw"],
    ["有没有搜索图标", "search"], ["给别人分享链接", "share"], ["不知道怎么设置", "settings"], ["可不可以下载", "mac-app-download"],
    ["請幫我瀏覽這個檔案夾並篩選內容", "sliders-horizontal"], ["預覽這份文件", "eye"],
  ]) {
    const res = zh(query)
    assert.equal(res.status, "match", `${query}: ${res.status}`)
    assert.equal(ids(res)[0], id, query)
  }
  assert.equal(zh("取销").status, "ambiguous")
  assert.deepEqual(zh("取销").ambiguous, ["circle-stop", "rotate-ccw", "x"])
  assert.equal(zh("导如").status, "ambiguous")
})

test("the disclosed zh-CN requests and the examples used for the pack are answered", () => {
  const check = (query, want, rivals = []) => {
    const found = ids(zh(query, { limit: 50 }))
    if (want === "-") return assert.deepEqual(found, [], query)
    assert.ok(want.split(",").includes(found[0]), `${query}: ${found[0]}`)
    for (const rival of rivals) assert.notEqual(found[0], rival)
  }
  for (const [, query, want] of [...rows("zh-probes.tsv"), ...rows("zh-tuning.tsv")]) check(query, want)
  for (const [query, want, rivals] of rows("zh-confusions.tsv")) check(query, want, rivals.split(","))
})

test("the required contrasts have the right status, first icon and direction", () => {
  for (const [query, status, id, direction] of [
    ["搜索", "match", "search", "keep"], ["提醒", "match", "bell", "keep"], ["撤销", "match", "rotate-ccw", "keep"], ["附件", "match", "paperclip", "keep"],
    ["返回", "match", "arrow-left", "mirror"], ["下载", "match", "mac-app-download", "keep"], ["警告", "match", "triangle-alert", "keep"], ["重试", "match", "refresh-cw", "keep"],
    ["返回上一页", "match", "arrow-left", "mirror"], ["撤销编辑", "match", "rotate-ccw", "keep"],
    ["永久删除", "match", "trash-2", "keep"], ["从列表移除", "match", "minus-circle", "keep"],
    ["保存草稿", "match", "save", "keep"], ["下载到本地", "match", "mac-app-download", "keep"],
    ["发送消息", "match", "paper-plane", "mirror"], ["分享链接", "match", "share", "keep"],
    ["停止生成", "match", "circle-stop", "keep"], ["停止播放", "match", "stop", "keep"], ["暂停播放", "match", "pause", "keep"], ["暂停", "match", "pause", "keep"],
    ["向右展开", "match", "chevron-right", "mirror"], ["断开网络", "match", "wifi-off", "keep"], ["添加附件", "match", "paperclip", "keep"],
    ["回车提交", "match", "corner-down-left", "mirror"], ["取消固定", "match", "pin-off", "keep"], ["文件 search", "match", "search", "keep"],
    ["上一步", "ambiguous", "arrow-left", "mirror"], ["取消", "ambiguous", "circle-stop", "keep"], ["重做", "match", "redo", "keep"], ["音频波形", "match", "waveform", "keep"], ["打印", "no-match"], ["静音", "no-match"], ["ＡＢＣ", "no-match"],
  ]) {
    const result = zh(query)
    assert.deepEqual([result.status, result.matches[0]?.id, result.matches[0]?.direction], [status, id, direction], query)
  }
  assert.deepEqual(zh("上一步").ambiguous, ["arrow-left", "rotate-ccw"])
  assert.deepEqual(zh("取消").ambiguous, ["circle-stop", "rotate-ccw", "x"])
  assert.deepEqual(zh("暂停").missing, [])
  assert.deepEqual(zh("暂停播放").missing, [])
  assert.deepEqual(zh("重做").missing, [])
  assert.deepEqual(zh("打印").missing, [{ term: "打印", nearest: [] }])
  assert.deepEqual(zh("静音").missing, [{ term: "静音", nearest: [] }])
  for (const [q, id] of [["pause", "pause"], ["redo", "redo"], ["stop", "stop"], ["waveform", "waveform"]]) {
    const res = zh(q)
    assert.deepEqual([res.status, res.matches[0]?.id, res.missing], ["match", id, []], q)
  }
  assert.deepEqual([zh("print").status, zh("print").missing], ["weak", [{ term: "打印", nearest: [] }]])
  assert.deepEqual([zh("mute").status, zh("mute").missing], ["weak", [{ term: "静音", nearest: [] }]])
  for (const q of ["暂停", "暂停播放", "暂停录音", "暂停下载", "播放器暂停按钮"]) {
    const found = ids(zh(q))
    assert.equal(found[0], "pause", q)
    assert.ok(!found.includes("stop") && !found.includes("circle-stop"), `${q}: stop icon must not appear (${found.join(", ")})`)
  }
  for (const q of ["pause", "pause button", "pause generation", "pause a running task", "pause playback", "pause recording"]) {
    const found = ids(zh(q))
    assert.equal(found[0], "pause", q)
    assert.ok(found[0] !== "stop" && found[0] !== "circle-stop", `${q}: stop icon must never be the answer for pause`)
  }
})

test("with the zh-CN pack every English request keeps its rows", () => {
  const plain = (list) => list.map(({ id, score, matched, record }) => ({ id, score, matched, record }))
  for (const file of ["tuning.tsv", "blind.tsv", "confusions.tsv"]) {
    for (const [query] of rows(file)) for (const limit of [undefined, 50]) assert.deepEqual(plain(zh(query, { limit }).matches), search(query, { limit }), query)
  }
  // Things that the catalog lacks may only lose rows.
  let lost = 0
  for (const [query] of rows("absent.txt")) {
    const before = search(query, { limit: 50 })
    const after = plain(zh(query, { limit: 50 }).matches)
    assert.deepEqual(after, before.filter((match) => after.some(({ id }) => id === match.id)), query)
    lost += before.length > after.length
  }
  assert.equal(lost, 4)
})
