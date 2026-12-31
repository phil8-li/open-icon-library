#!/usr/bin/env node
// Rebuild the script-free comparison sheet with node tools/build-confusions.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createSprite } from "../sprite.mjs";

const read = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const catalog = read("icons.json");
const icons = new Map(catalog.map((icon) => [icon.name, icon]));
const semantics = read("semantics.json").icons;

// Each specimen pairs an example Chinese label with the English catalog label.
const undo = ["rotate-ccw", "撤销", "Reverse the last edit. Keep the counterclockwise arrow in both directions."];
const groups = [
  ["返回 vs 撤销", "Back vs Undo", "Back changes the view. Undo changes the work. Reply starts a message.", [
    ["arrow-left", "返回", "Go back to the previous view without reverting an edit."],
    ["chevron-left", "上一个", "Move to the previous item in a sequence. Name it if context is missing."],
    undo,
    ["corner-up-left", "回复", "Reply in a thread. The bent shaft distinguishes it from Back."],
  ]],
  ["删除 vs 移除", "Delete vs Remove", "Name the object and the consequence. Removing a file from a list need not delete it.", [
    ["trash-2", "删除", "Delete the item. Say whether it can be restored."],
    ["minus-circle", "移除", "Remove from this collection without deleting the original."],
    ["x", "关闭", "Dismiss the view, not the item. Never rely on a cross alone for deletion."],
    ["file-x-2", "移除文件", "Remove a specific file. Say which copy or attachment is affected."],
  ]],
  ["保存 vs 下载", "Save vs Download", "Save updates the current document. Download makes a local copy. Only the down arrow means Download here.", [
    ["save", "保存", "Save changes in place. A disk does not specify a download destination."],
    ["mac-app-download", "下载", "Download a copy to this device. Look for the line below the arrow."],
    ["download-chevron", "打开", "Open details. This chevron points forward, not down."],
    ["download-shield", "下载安全警告", "Warn about download safety. Name the risk; this is not a download button."],
  ]],
  ["发送 vs 分享", "Send vs Share", "Send delivers to a recipient. Share opens options for passing something on.", [
    ["paper-plane", "发送", "Send a message to the current recipient, not to a share menu."],
    ["paper-plane-filled", "发送", "The filled plane still means Send. Fill alone does not confirm delivery."],
    ["share", "分享", "Open sharing options. Label the tray arrow to distinguish it from Upload."],
  ]],
  ["暂停 vs 停止", "Pause vs Stop", "Pause holds a position for resuming. Stop ends the operation. Never use Stop for a resumable pause.", [
    ["pause", "暂停", "Hold playback or a timer so it can resume from the same position."],
    ["stop", "停止", "End playback or recording completely. Never use Stop for a resumable pause."],
    ["circle-stop", "停止", "End playback or generation inside a circle. Never use Stop for a resumable pause."],
    ["square", "未选中", "An unchecked box is a state, not a playback control."],
    ["play", "播放", "Start or resume playback. Do not use this triangle to stand for Pause."],
    ["play-circle", "播放视频", "Start the video. Look for an outlined triangle, not a solid stop square."],
  ]],
  ["警告 vs 提醒", "Warning vs Reminder", "A bell signals a notification, not a hazard. At 14 and 16 px, <code>download-shield</code> and <code>shield-alert</code> look nearly identical. Use visible text to distinguish a download warning from a general security alert.", [
    ["triangle-alert", "警告", "Warn of a hazard. Name the danger rather than relying on the tiny dot."],
    ["circle-alert", "错误", "Explain a failure and the next step. Do not use it for a routine reminder."],
    ["shield-alert", "安全警报", "Name the security threat. The shield alone cannot specify a download risk."],
    ["bell", "通知提醒", "Show notifications. Pair a scheduled reminder with its time."],
    ["clock", "时间", "Show a time or duration. Do not imply that a reminder has been set."],
  ]],
  ["重试 vs 撤销", "Retry vs Undo", "Label a retry explicitly. Clockwise reload, clockwise redo and counterclockwise undo differ in loop closure and arrowhead direction.", [
    ["refresh-cw", "刷新", "Reload data. If repeating a failed action, label it Retry / 重试, not Undo or Redo."],
    undo,
    ["redo", "重做", "Reapply the last undone edit. Keep the clockwise arrow in both directions."],
    ["history", "历史记录", "Browse previous versions. The clock hands distinguish this from Undo and Redo."],
  ]],
  ["搜索 vs 附件", "Search vs Attach", "The magnifier finds an item. The clip adds it to a message. Upload transfers it to storage.", [
    ["search", "搜索", "Search for an item. Look for a single round lens with a handle."],
    ["paperclip", "添加附件", "Attach a file to a message. A clip does not promise cloud storage."],
    ["upload-cloud", "上传", "Transfer to cloud storage. Name the destination, not just the file."],
  ]],
  ["固定 vs 取消固定", "Pin vs Unpin", "Distinguish the Pinned state from the Unpin action. A change of fill alone cannot name the next action.", [
    ["pin", "固定", "Pin an item in place. Not a map marker."],
    ["pin-filled", "已固定", "This is the pinned state. Name the next action separately."],
    ["pin-off", "取消固定", "Remove the pin, not the item. The diagonal slash marks the action."],
  ]],
];
const directional = ["arrow-left", "chevron-left", "corner-up-left", "paper-plane", "external-link", "file-text", "panel-left-open", "sign-in-door", "download-chevron"];
const fixed = ["rotate-ccw", "redo", "refresh-cw", "clock", "search", "check", "circle-help", "triangle-alert", "save", "trash-2", "mac-app-download", "share", "pause", "stop", "circle-stop", "waveform", "paperclip", "bell"];
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const zh = (label) => `<span lang="zh-Hans">${label}</span>`;
const number = (i) => String(i + 1).padStart(2, "0");
const compact = (name) => Boolean(icons.get(name).compactSvg);
const primary = (name) => `primary ${icons.get(name).svg.match(/viewBox="0 0 (\d+) /)[1]}u master`;
const small = (name) => compact(name) ? "16px compact master" : primary(name);

function glyph(name, size) {
  const suffix = size <= 16 && compact(name) ? "-16" : "";
  return `<svg width="${size}" height="${size}"><use href="#icon-${name}${suffix}"></use></svg>`;
}

function surfaces(samples) {
  return `<div class="light" aria-hidden="true">${samples}</div>\n        <div class="dark" aria-hidden="true">${samples}</div>`;
}

function label(name, chinese) {
  return `<strong>${zh(chinese)} / ${escape(semantics[name].label)}</strong><code>${name}</code>`;
}

function group([chinese, english, note, rows], i) {
  return `    <article>
      <h3><b>${number(i)}</b> ${zh(chinese)} <span>${english}</span></h3>
      <p>${note}</p>
      <div class="row scale"><span>Label / ID</span>${surfaces("<span>14</span><span>16</span><span>20</span><span>24</span>")}</div>
${rows.map(([name, text]) => `      <div class="row">
        <div>${label(name, text)}${compact(name) ? `<small>14 / 16: ${small(name)}</small>` : ""}</div>
        ${surfaces([14, 16, 20, 24].map((size) => glyph(name, size)).join(""))}
      </div>`).join("\n")}
    </article>`;
}

function card([name, [text, rule]], i) {
  return `    <article class="card">
      <div class="samples">${surfaces(glyph(name, 14) + glyph(name, 16))}</div>
      <details>
        <summary>Reveal ${number(i)}</summary>
        <div>${label(name, text)}<small>${small(name)}</small><p>${rule}</p></div>
      </details>
    </article>`;
}

function strip(names, policy) {
  return names.map((name) => {
    if ((semantics[name].direction ?? "keep") !== policy || Boolean(icons.get(name).rtl) !== (policy === "mirror")) {
      throw new Error(`${name}: check direction against the catalog`);
    }
    const pair = glyph(name, 16) + glyph(name, 24);
    return `      <div class="row ${policy}">
        <div><code>${name}</code><small>${policy}${compact(name) ? " · compact at 16" : ""}</small></div>
        ${surfaces(`<span dir="ltr">${pair}</span><span dir="rtl">${pair}</span>`)}
      </div>`;
  }).join("\n");
}

export function renderConfusions() {
  const answers = new Map(groups.flatMap(([, , , rows]) => rows.map(([name, ...answer]) => [name, answer])));
  const sprite = createSprite(catalog, [...answers.keys(), ...directional, ...fixed], { compact: true });
  // A fixed Fisher–Yates shuffle removes ordering clues without changing the sheet on every build.
  const cards = [...answers];
  let seed = 0x20261225;
  for (let i = cards.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor(seed / 2 ** 32 * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return `<!doctype html>
<!-- Generated by tools/build-confusions.mjs. Edit the sheet there. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, follow">
  <meta name="color-scheme" content="light">
  <title>Icon contrasts · Open Icon Library</title>
  <meta name="description" content="Compare similar interface icons on light and dark surfaces, reveal bilingual labels and check which icons mirror in right-to-left layouts.">
  <link rel="icon" type="image/svg+xml" href="./favicon.svg">
  <link rel="stylesheet" href="./styles/tokens.css">
  <link rel="stylesheet" href="./styles/confusions.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to comparisons</a>
${sprite}  <header>
    <a href="../index.html#browse">Open Icon Library</a>
    <nav aria-label="Sheet sections">
      <a href="#pairs">A / Pairs</a>
      <a href="#blind">B / Blind cards</a>
      <a href="#direction">C / RTL</a>
    </nav>
  </header>
  <main id="main" tabindex="-1">
    <h1>Icon contrasts</h1>
    <p>Which action will the button take? Compare the shapes, then check whether the words make the difference clear.</p>
    <section id="pairs">
      <h2><b>A</b> Similar actions ${zh("易混淆操作")}</h2>
      <p>Read each light and dark strip from left to right: 14, 16, 20 and 24 px. The default is the primary 24u master. <code>download-chevron</code> uses a primary 16u master. Where marked, the 16px compact master replaces the primary at 14 and 16 px.</p>
      <div class="pairs">
${groups.map(group).join("\n")}
      </div>
    </section>
    <section id="blind">
      <h2><b>B</b> Blind cards ${zh("盲测卡片")}</h2>
      <p>Name the action before revealing the label. Each surface shows 14 px, then 16 px.</p>
      <p class="note">${zh("合成对照卡片，未进行真人可用性测试")} / Synthetic contrast cards, not a human usability study.</p>
      <div class="cards">
${cards.map(card).join("\n")}
      </div>
    </section>
    <section id="direction">
      <h2><b>C</b> Direction in RTL ${zh("镜像对照")}</h2>
      <p>Each surface starts with LTR at 16 and 24 px, then RTL at 16 and 24 px. Only the glyph changes orientation. The size order stays fixed.</p>
      <h3>Mirror in RTL</h3>
      <p>Flip the drawing horizontally when it follows the reading direction.</p>
      <div class="strips">
${strip(directional, "mirror")}
      </div>
      <h3>Keep in RTL</h3>
      <p>Never flip these icons. Keep Undo counterclockwise, Redo and Retry clockwise, media transport and clock hands in place. Preserve the magnifier, checkmark and help lifebuoy (<code>circle-help</code>).</p>
      <div class="strips">
${strip(fixed, "keep")}
      </div>
    </section>
  </main>
  <footer><a href="#main">Back to top</a><a href="../index.html#browse">Browse the catalog</a></footer>
</body>
</html>
`;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  writeFileSync(new URL("../site/confusions.html", import.meta.url), renderConfusions());
}
