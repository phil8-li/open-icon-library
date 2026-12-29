#!/usr/bin/env node
// Render animated icon stories as PNG frame strips (and measure them) with headless Chrome.
//
//   node scripts/render-frames.mjs --out-dir /tmp/strips [--frames 8] [--sizes 16,32] [--zoom 72]
//     [--dpr 2] [--at 120,260] [--no-peak] [--sheet /tmp/batch.png] [--metrics /tmp/m.json]
//     [--title "Batch A · before"] [--root <checkout>] (--all | --set core | <icon-name>...)
//
// For every icon the real story code (site/engine/stories/*.mjs) is played through the real
// authoritative clock (site/engine/player.mjs `StoryRun.seek(ms)`), exactly as the animated lab
// does, and one PNG strip is written per icon:
//
//   columns  N evenly spaced times from 0 to the story's duration, plus key poses
//            (the automatically detected peak pose ★ and any --at times), each labelled in ms
//   rows     every --sizes value on a light and a dark surface (true CSS px at --dpr), plus an
//            optional --zoom row so the reviewer can read the geometry
//   footer   the motion-energy curve (pixel change from rest over time) with the frame times marked
//
// Corner ticks mark the icon's viewBox so ink that leaves the box (clipping / collision risk) is
// visible. Alongside the pictures every story is measured by rasterising the baked frame every
// 10 ms (see `analyze()` below) and reported in --metrics JSON and on stdout:
//
//   peakMs / peakDiff     when the pose is furthest from rest, and how far (fraction of rest ink)
//   clockMs               the playback clock of the run (`duration` is what the story declares)
//   settleMs              one-shots: last sample more than 2% of the rest ink away from rest
//                         holds: arrival, the first sample from which every later one stays within
//                         2% of the final held pose. Compare it with clockMs; it is not the clock
//   startDiff / endDiff   rest fidelity at t=0 and at the end (one-shots must be 0)
//   maxJump / maxJumpMs   largest change between consecutive 10 ms frames (pops, flashes)
//   minInk                least ink on screen at any moment (fraction of rest ink; blank frames)
//   overflow              how far ink leaves the viewBox (24-unit grid units), beyond the rest pose
//   scaled                elements that carry a scale() transform over stroked ink (stroke invariance)
//   flags                 human-readable warnings derived from the numbers above
//
// The metrics come from the primary master at 48 px, never from a 16 px compact master, and only
// from ICON_STORIES. A story that lives in an app needs its own harness.
//
// The strip + metrics are the evidence for motion review (render → visual critique → fix → re-verify).
// Keep --frames/--sizes/--zoom/--dpr identical between iterations so before/after strips compare.
import { spawn, execFileSync } from "node:child_process"
import { createServer } from "node:http"
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, statSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, extname, join, resolve, normalize, sep } from "node:path"
import { fileURLToPath } from "node:url"

const argv = process.argv.slice(2)
const opt = {
  outDir: "",
  frames: 8,
  sizes: [16, 32],
  zoom: 0,
  dpr: 2,
  at: [],
  peak: true,
  sheet: "",
  metrics: "",
  title: "",
  root: resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  all: false,
  set: "",
  analyzeOnly: false,
  chrome: process.env.CHROME || "google-chrome",
}
const names = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === "--out-dir") opt.outDir = argv[++i]
  else if (a === "--frames") opt.frames = Math.max(2, Number(argv[++i]))
  else if (a === "--sizes") opt.sizes = argv[++i].split(",").map(Number).filter(Boolean)
  else if (a === "--zoom") opt.zoom = Number(argv[++i])
  else if (a === "--dpr") opt.dpr = Number(argv[++i])
  else if (a === "--at") opt.at = argv[++i].split(",").map(Number).filter((n) => Number.isFinite(n))
  else if (a === "--no-peak") opt.peak = false
  else if (a === "--sheet") opt.sheet = argv[++i]
  else if (a === "--metrics") opt.metrics = argv[++i]
  else if (a === "--title") opt.title = argv[++i]
  else if (a === "--root") opt.root = resolve(argv[++i])
  else if (a === "--all") opt.all = true
  else if (a === "--set") opt.set = argv[++i]
  else if (a === "--analyze-only") opt.analyzeOnly = true
  else if (a === "-h" || a === "--help") usage(0)
  else if (a.startsWith("--")) usage(2, `unknown flag ${a}`)
  else names.push(...a.split(",").filter(Boolean))
}
function usage(code, msg) {
  if (msg) console.error(msg)
  console.error(
    "usage: render-frames.mjs --out-dir DIR [--frames 8] [--sizes 16,32] [--zoom 72] [--dpr 2] [--at ms,ms]\n" +
      "         [--no-peak] [--sheet batch.png] [--metrics m.json] [--title T] [--root checkout] [--analyze-only]\n" +
      "         (--all | --set <core|lucide|product|foundation> | icon-name...)"
  )
  process.exit(code)
}
if ((!opt.outDir && !opt.analyzeOnly) || (!opt.all && !opt.set && names.length === 0)) usage(2)

const icons = JSON.parse(readFileSync(join(opt.root, "icons.json"), "utf8"))
let list = opt.all ? icons.map((i) => i.name) : opt.set ? icons.filter((i) => i.set === opt.set).map((i) => i.name) : names
const unknown = list.filter((n) => !icons.some((i) => i.name === n))
if (unknown.length) usage(2, `unknown icon(s): ${unknown.join(", ")}`)

// ---------------------------------------------------------------- static server (read-only)
const MIME = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".css": "text/css" }
const HARNESS = `<!doctype html><meta charset="utf-8"><title>frames</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:0;background:#fff;font:12px/1.3 ui-monospace,Menlo,monospace;color:#111}
#stage{position:absolute;left:-10000px;top:0}
.strip{display:inline-block;padding:14px 18px 12px;background:#fff}
.hd{font:600 14px system-ui,sans-serif;margin:0 0 2px}
.hd small{font:500 11px ui-monospace,monospace;color:#555;margin-left:8px}
.says{font:11px system-ui,sans-serif;color:#444;margin:0 0 8px;max-width:var(--maxw)}
.grid{display:grid;grid-template-columns:72px repeat(var(--cols),max-content);gap:0;align-items:center}
.lab{font-size:10px;color:#666;padding-right:6px;text-align:right}
.ms{font-size:10px;color:#333;text-align:center;padding:0 0 3px}
.ms.key{color:#b91c1c;font-weight:700}
.cell{display:flex;align-items:center;justify-content:center;border-left:1px solid rgba(128,128,128,.12)}
.light{background:#fff;color:#0a0a0a}.dark{background:#0a0a0a;color:#fafafa}.zoomc{background:#fafafa;color:#0a0a0a}
.box{position:relative;display:inline-flex}
.box>svg{display:block;overflow:visible}
.tk{position:absolute;width:3px;height:3px;border-color:rgba(225,29,72,.55);border-style:solid;border-width:0}
.tk.a{left:-4px;top:-4px;border-left-width:1px;border-top-width:1px}
.tk.b{right:-4px;top:-4px;border-right-width:1px;border-top-width:1px}
.tk.c{left:-4px;bottom:-4px;border-left-width:1px;border-bottom-width:1px}
.tk.d{right:-4px;bottom:-4px;border-right-width:1px;border-bottom-width:1px}
.foot{display:flex;gap:10px;align-items:flex-start;margin-top:8px}
.flags{font-size:10px;color:#b91c1c;max-width:420px}
.flags.ok{color:#15803d}
.sheet-title{font:700 18px system-ui,sans-serif;padding:14px 18px 0}
</style>
<div id="root"></div><div id="stage"></div>
<script type="module">
import { StoryRun } from "/site/engine/player.mjs";
import { ICON_STORIES } from "/site/engine/stories.mjs";
import { parseIconSvg } from "/site/catalog-meta.mjs";
const icons = await (await fetch("/icons.json")).json();
const byName = Object.fromEntries(icons.map((i) => [i.name, i]));
const markupFor = (icon, size) => (icon.compactSvg && size <= 16 ? icon.compactSvg : icon.svg);
const vbOf = (svg) => (svg.getAttribute("viewBox") || "0 0 24 24").split(/[\\s,]+/).map(Number);

function mountRun(name, size, host) {
  const icon = byName[name];
  const story = ICON_STORIES[name];
  const slot = document.createElement("span");
  slot.className = "box";
  slot.style.width = slot.style.height = size + "px";
  host.append(slot);
  const svg = parseIconSvg(markupFor(icon, size), { size });
  slot.append(svg);
  const run = new StoryRun(slot, svg, story, 1);
  story.animate(run.stageSvg, run);
  return { run, slot, svg, story };
}

// ---- bake computed animation state into a standalone SVG string (for rasterised measurement)
const BAKE = ["transform", "transform-origin", "transform-box", "opacity", "fill-opacity", "stroke-opacity", "stroke-dasharray", "stroke-dashoffset", "visibility", "display"];
// geometry properties that WAAPI can animate as CSS (e.g. circle r); baked only where they apply
const GEOM = { circle: ["cx", "cy", "r"], ellipse: ["cx", "cy", "rx", "ry"], rect: ["x", "y", "width", "height", "rx", "ry"] };
function bake(stage, pad) {
  const clone = stage.cloneNode(true);
  const src = [stage, ...stage.querySelectorAll("*")];
  const dst = [clone, ...clone.querySelectorAll("*")];
  for (let i = 0; i < src.length; i++) {
    const cs = getComputedStyle(src[i]);
    const parts = [];
    for (const p of BAKE) parts.push(p + ":" + cs.getPropertyValue(p));
    for (const p of GEOM[src[i].tagName.toLowerCase()] || []) { const v = cs.getPropertyValue(p); if (v && v !== "auto") parts.push(p + ":" + v); }
    if (i === 0) parts.push("color:#000;overflow:visible");
    dst[i].setAttribute("style", parts.join(";"));
  }
  const [x, y, w, h] = vbOf(stage);
  const px = w * pad, py = h * pad;
  clone.setAttribute("viewBox", [x - px, y - py, w + 2 * px, h + 2 * py].join(" "));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return new XMLSerializer().serializeToString(clone);
}

const R = 144, PAD = 0.25; // raster size of the padded box; viewBox occupies the middle R/(1+2*PAD)
const canvas = document.createElement("canvas");
canvas.width = canvas.height = R;
const ctx2d = canvas.getContext("2d", { willReadFrequently: true });
async function raster(markup) {
  const img = new Image(R, R);
  // only the root <svg> width/height (never stroke-width): the root tag is the first tag in the markup
  const fixed = markup.replace(/^<svg\b[^>]*>/, (tag) => tag.replace(/\s(width|height)="[^"]*"/g, "").replace(/^<svg/, '<svg width="' + R + '" height="' + R + '"'));
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(fixed);
  await img.decode();
  ctx2d.clearRect(0, 0, R, R);
  ctx2d.drawImage(img, 0, 0, R, R);
  // RGBA, so colour-only changes inside multi-colour (product) glyphs also count as change
  return new Uint8Array(ctx2d.getImageData(0, 0, R, R).data);
}
function inkSum(a) { let s = 0; for (let i = 3; i < a.length; i += 4) s += a[i]; return s; }
function diff(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i += 4) {
    s += Math.max(Math.abs(a[i + 3] - b[i + 3]), (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3);
  }
  return s;
}
function overflowUnits(a, vbW) {
  // furthest ink pixel (alpha > 96) outside the viewBox, in 24-unit grid units
  const inner = R / (1 + 2 * PAD), off = (R - inner) / 2, unit = inner / 24;
  let m = 0;
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
    if (a[(y * R + x) * 4 + 3] <= 96) continue;
    const dx = Math.max(off - x - 0.5, x + 0.5 - (off + inner), 0);
    const dy = Math.max(off - y - 0.5, y + 0.5 - (off + inner), 0);
    const d = Math.max(dx, dy);
    if (d > m) m = d;
  }
  return m / unit;
}
function scaleOf(el) {
  const t = getComputedStyle(el).transform;
  const m = t && t !== "none" && t.match(/matrix\\(([^)]+)\\)/);
  if (!m) return [1, 1];
  const [a, b, c, d] = m[1].split(",").map(Number);
  return [Math.hypot(a, b), Math.hypot(c, d)];
}
// stroke invariance: flag any element whose scale CHANGES during the story (static wrapper scales
// such as the Lucide wrapper g transform="scale(…)" are part of the rest drawing and are ignored)
function scaledStroke(stage, base) {
  const out = [];
  const els = [...stage.querySelectorAll("*")];
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    const [sx0, sy0] = base[i] || [1, 1];
    const [s1, s2] = scaleOf(el);
    const sx = s1 / sx0, sy = s2 / sy0;
    if (Math.abs(sx - 1) > 0.015 || Math.abs(sy - 1) > 0.015) {
      const stroked = el.matches("path,circle,line,rect,polyline,polygon,ellipse") ? el : el.querySelector("path,circle,line,rect,polyline,polygon,ellipse");
      if (stroked && el.closest("mask,clipPath") === null) out.push({ tag: el.tagName, sx: +sx.toFixed(3), sy: +sy.toFixed(3) });
    }
  }
  return out;
}

window.analyze = async (name) => {
  const stage = document.getElementById("stage");
  stage.replaceChildren();
  const { run, story } = mountRun(name, 48, stage);
  const restSvg = run.originalSvg.cloneNode(true);
  stage.append(restSvg);
  const rest = await raster(bake(restSvg, PAD));
  restSvg.remove();
  const restInk = Math.max(1, inkSum(rest));
  const vbW = vbOf(run.stageSvg)[2];
  const restOverflow = overflowUnits(rest, vbW);
  const dur = run.duration;
  const curve = [];
  let prev = null, maxJump = 0, maxJumpMs = 0, peakDiff = 0, peakMs = 0, overflow = 0, overflowMs = 0, scaled = [], scaledMs = null, minInk = Infinity, minInkMs = 0;
  run.renderAt(0);
  const baseScales = [...run.stageSvg.querySelectorAll("*")].map(scaleOf);
  const poses = []; // held stories only: every pose, to compare with the last one
  const steps = Math.ceil(dur / 10);
  for (let i = 0; i <= steps; i++) {
    const ms = Math.min(i * 10, dur); // the last sample is exactly the end of the clock
    run.renderAt(ms);
    const a = await raster(bake(run.stageSvg, PAD));
    const dv = diff(a, rest) / restInk;
    const ink = inkSum(a) / restInk;
    if (ink < minInk) { minInk = ink; minInkMs = ms; }
    curve.push([ms, +dv.toFixed(4)]);
    if (dv > peakDiff) { peakDiff = dv; peakMs = ms; }
    if (prev) { const j = diff(a, prev) / restInk; if (j > maxJump) { maxJump = j; maxJumpMs = ms; } }
    const ov = overflowUnits(a, vbW) - restOverflow;
    if (ov > overflow) { overflow = ov; overflowMs = ms; }
    if (!scaled.length) { const s = scaledStroke(run.stageSvg, baseScales); if (s.length) { scaled = s; scaledMs = ms; } }
    if (story.holds) poses.push(a);
    prev = a;
  }
  const startDiff = curve[0][1];
  const endDiff = curve[curve.length - 1][1];
  let settle = 0;
  if (story.holds) {
    // arrival: first sample from which the pose stays within 2% (of rest ink) of the final held pose
    let i = poses.length - 1;
    while (i > 0 && diff(poses[i - 1], prev) / restInk <= 0.02) i--;
    settle = curve[i][0];
  } else {
    for (const [ms, dv] of curve) if (dv > 0.02) settle = ms;
  }
  const clipped = !!run.stageSvg.querySelector("[clip-path],[mask]");
  const flags = [];
  if (startDiff > 0.01) flags.push("t=0 differs from rest (" + (startDiff * 100).toFixed(1) + "%)");
  if (!story.holds && endDiff > 0.01) flags.push("end differs from rest (" + (endDiff * 100).toFixed(1) + "%)");
  if (peakDiff < 0.12) flags.push("low visible change at peak (" + (peakDiff * 100).toFixed(0) + "% of ink)");
  if (minInk < 0.5) flags.push("glyph mostly vanishes: " + Math.round(minInk * 100) + "% of rest ink @" + minInkMs + "ms");
  if (maxJump > 0.35) flags.push("pop/flash: " + (maxJump * 100).toFixed(0) + "% change in 10 ms @" + maxJumpMs + "ms");
  if (overflow > 0.6) flags.push((clipped ? "(clipped) " : "") + "ink leaves viewBox by " + overflow.toFixed(1) + "u @" + overflowMs + "ms");
  if (scaled.length) flags.push("scale() on stroked ink @" + scaledMs + "ms (" + scaled.map((s) => s.sx + "x" + s.sy).join(",") + ")");
  stage.replaceChildren();
  return {
    name, rung: story.rung, motionClass: story.motionClass, holds: story.holds, duration: story.duration, clockMs: dur,
    means: story.means, says: story.says,
    peakMs, peakDiff: +peakDiff.toFixed(3), settleMs: settle, startDiff, endDiff,
    maxJump: +maxJump.toFixed(3), maxJumpMs, minInk: +minInk.toFixed(3), minInkMs, overflow: +overflow.toFixed(2), overflowMs, clipped, scaled, flags, curve,
  };
};

function sparkline(curve, times, keyTimes, width, height) {
  const dur = curve[curve.length - 1][0] || 1;
  const max = Math.max(0.05, ...curve.map((c) => c[1]));
  const pts = curve.map(([t, v]) => (t / dur * width).toFixed(1) + "," + (height - v / max * (height - 2) - 1).toFixed(1)).join(" ");
  const marks = times.map((t) => '<line x1="' + (t / dur * width).toFixed(1) + '" x2="' + (t / dur * width).toFixed(1) + '" y1="0" y2="' + height + '" stroke="' + (keyTimes.has(t) ? "#b91c1c" : "#94a3b8") + '" stroke-width="1" stroke-dasharray="' + (keyTimes.has(t) ? "" : "2 2") + '"/>').join("");
  return '<svg width="' + width + '" height="' + height + '" style="background:#f8fafc;border:1px solid #e2e8f0">' + marks + '<polyline points="' + pts + '" fill="none" stroke="#0f172a" stroke-width="1.25"/></svg>';
}

window.buildStrip = (name, cfg, m) => {
  const root = document.getElementById("root");
  root.replaceChildren();
  const story = ICON_STORIES[name];
  const times = cfg.times;
  const keyTimes = new Set(cfg.keyTimes);
  const strip = document.createElement("div");
  strip.className = "strip";
  strip.id = "strip";
  const maxSize = Math.max(...cfg.sizes, cfg.zoom || 0);
  const colW = Math.max(46, Math.round(maxSize * 1.75));
  strip.style.setProperty("--cols", String(times.length));
  strip.style.setProperty("--maxw", 72 + colW * times.length + "px");
  const title = cfg.title ? '<small>' + cfg.title + '</small>' : "";
  strip.innerHTML = '<div class="hd">' + name + '<small>rung ' + story.rung + ' · ' + story.motionClass + ' · ' + (story.holds ? "holds" : "one-shot") + ' · ' + m.clockMs + ' ms</small>' + title + '</div>' +
    '<div class="says">' + story.means + ' — ' + story.says + '</div>';
  const grid = document.createElement("div");
  grid.className = "grid";
  grid.append(Object.assign(document.createElement("div"), { className: "lab", textContent: "" }));
  for (const t of times) {
    const d = document.createElement("div");
    d.className = "ms" + (keyTimes.has(t) ? " key" : "");
    d.style.width = colW + "px";
    d.textContent = (t === m.peakMs && cfg.peak ? "★" : "") + Math.round(t) + "ms";
    grid.append(d);
  }
  const rows = [];
  for (const s of cfg.sizes) for (const theme of ["light", "dark"]) rows.push({ s, theme, label: s + "px " + theme });
  if (cfg.zoom) rows.push({ s: cfg.zoom, theme: "zoomc", label: cfg.zoom + "px" });
  strip.append(grid);
  root.append(strip); // cells must be rendered before stories measure paths (getTotalLength)
  for (const r of rows) {
    grid.append(Object.assign(document.createElement("div"), { className: "lab", textContent: r.label }));
    for (const t of times) {
      const cell = document.createElement("div");
      cell.className = "cell " + r.theme;
      cell.style.width = colW + "px";
      cell.style.height = Math.round(r.s * 1.75) + "px";
      grid.append(cell);
      const { run, slot } = mountRun(name, r.s, cell);
      for (const k of ["a", "b", "c", "d"]) slot.append(Object.assign(document.createElement("i"), { className: "tk " + k }));
      run.seek(t);
    }
  }
  const foot = document.createElement("div");
  foot.className = "foot";
  foot.innerHTML = sparkline(m.curve, times, keyTimes, Math.min(72 + colW * times.length - 440, 520) > 160 ? Math.min(72 + colW * times.length - 440, 520) : 200, 34) +
    '<div class="flags ' + (m.flags.length ? "" : "ok") + '">peak ' + m.peakMs + 'ms (' + Math.round(m.peakDiff * 100) + '% of ink) · ' +
    (story.holds ? "arrives " : "settles ") + m.settleMs + 'ms' + (m.flags.length ? "<br>⚠ " + m.flags.join("<br>⚠ ") : " · no flags") + '</div>';
  strip.append(foot);
  root.append(strip);
  const r = strip.getBoundingClientRect();
  return { x: r.left + scrollX, y: r.top + scrollY, width: Math.ceil(r.width), height: Math.ceil(r.height) };
};
window.__ready = true;
</script>`

const root = normalize(opt.root + sep)
const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0])
  if (url === "/__frames.html") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
    return res.end(HARNESS)
  }
  const file = normalize(join(opt.root, url))
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404)
    return res.end("not found")
  }
  res.writeHead(200, { "content-type": (MIME[extname(file)] || "application/octet-stream") + "; charset=utf-8" })
  res.end(readFileSync(file))
})
await new Promise((ok) => server.listen(0, "127.0.0.1", ok))
const base = `http://127.0.0.1:${server.address().port}`

// ---------------------------------------------------------------- headless Chrome over CDP
const profile = mkdtempSync(join(tmpdir(), "oil-frames-"))
const chrome = spawn(opt.chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" })
const cleanup = () => {
  try { chrome.kill("SIGKILL") } catch {}
  try { server.close() } catch {}
  try { rmSync(profile, { recursive: true, force: true }) } catch {}
}
process.on("exit", cleanup)
const portFile = join(profile, "DevToolsActivePort")
for (let i = 0; i < 200 && !existsSync(portFile); i++) await new Promise((r) => setTimeout(r, 50))
if (!existsSync(portFile)) throw new Error("Chrome did not start (no DevToolsActivePort)")
const port = readFileSync(portFile, "utf8").split("\n")[0].trim()
let target
for (let i = 0; i < 50 && !target; i++) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  target = targets.find((t) => t.type === "page")
  if (!target) await new Promise((r) => setTimeout(r, 100))
}
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad })
let seq = 0
const pending = new Map()
const waiters = []
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const { ok, bad } = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error ? bad(new Error(msg.error.message)) : ok(msg.result)
  } else if (msg.method) {
    for (const w of waiters.splice(0)) w(msg)
  }
}
const cdp = (method, params = {}) => new Promise((ok, bad) => { const id = ++seq; pending.set(id, { ok, bad }); ws.send(JSON.stringify({ id, method, params })) })
async function evaluate(expression) {
  const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
  return r.result.value
}

await cdp("Page.enable")
await cdp("Runtime.enable")
await cdp("Emulation.setDeviceMetricsOverride", { width: 2400, height: 1200, deviceScaleFactor: opt.dpr, mobile: false })
await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] })
await cdp("Page.navigate", { url: `${base}/__frames.html` })
for (let i = 0; i < 200; i++) {
  try { if (await evaluate("window.__ready === true")) break } catch {}
  await new Promise((r) => setTimeout(r, 50))
}

if (opt.outDir) mkdirSync(opt.outDir, { recursive: true })
const all = []
const pngs = []
for (const name of list) {
  let m
  try {
    m = await evaluate(`window.analyze(${JSON.stringify(name)})`)
  } catch (err) {
    console.log(`${name.padEnd(22)} ✖ story failed to play: ${String(err.message).split("\n")[0]}`)
    all.push({ name, error: String(err.message) })
    continue
  }
  all.push(m)
  const line = `${name.padEnd(22)} r${m.rung} ${m.holds ? "hold" : "once"} ${String(m.clockMs).padStart(5)}ms peak@${String(m.peakMs).padStart(4)} ${String(Math.round(m.peakDiff * 100)).padStart(3)}% ${m.holds ? "arrive" : "settle"} ${String(m.settleMs).padStart(4)} ${m.flags.length ? "⚠ " + m.flags.join(" | ") : ""}`
  console.log(line)
  if (opt.analyzeOnly) continue
  const dur = m.clockMs
  const set = new Set()
  for (let i = 0; i < opt.frames; i++) set.add(Math.round((dur * i) / (opt.frames - 1)))
  const keyTimes = []
  if (opt.peak && m.peakMs > 0) keyTimes.push(m.peakMs)
  for (const t of opt.at) if (t >= 0 && t <= dur) keyTimes.push(Math.round(t))
  for (const k of keyTimes) {
    for (const t of [...set]) if (Math.abs(t - k) < Math.max(12, dur / opt.frames / 3) && t !== 0 && t !== dur) set.delete(t)
    set.add(k)
  }
  const times = [...set].sort((a, b) => a - b)
  const cfg = { times, keyTimes, sizes: opt.sizes, zoom: opt.zoom, title: opt.title, peak: opt.peak }
  const clip = await evaluate(`window.buildStrip(${JSON.stringify(name)}, ${JSON.stringify(cfg)}, ${JSON.stringify(m)})`)
  const shot = await cdp("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 }, captureBeyondViewport: true })
  const file = join(opt.outDir, `${name}.png`)
  writeFileSync(file, Buffer.from(shot.data, "base64"))
  pngs.push(file)
}

if (opt.metrics) {
  mkdirSync(dirname(resolve(opt.metrics)), { recursive: true })
  writeFileSync(opt.metrics, JSON.stringify(all, null, 1))
}
if (opt.sheet && pngs.length) {
  const args = ["-background", "white"]
  if (opt.title) args.push("(", "-size", "1200x44", "-gravity", "west", "-font", "DejaVu-Sans-Bold", "-pointsize", String(18 * opt.dpr), `label:  ${opt.title}`, ")")
  args.push(...pngs, "-gravity", "west", "-append", resolve(opt.sheet))
  execFileSync("magick", args)
  console.log(`sheet: ${resolve(opt.sheet)}`)
}
if (opt.outDir && pngs.length) console.log(`strips: ${resolve(opt.outDir)} (${pngs.length})`)
ws.close()
cleanup()
process.exit(0)
