#!/usr/bin/env node
// Zero-dependency static quality gate for Open Icon Library.
// Usage: node check.mjs [--only static] [--json]

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const JSON_MODE = process.argv.includes("--json");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const results = [];
function record(check, ok, detail) {
  results.push({ check, ok, detail });
}

const GLSL_RESERVED = new Set([
  "active", "asm", "cast", "class", "common", "enum", "extern", "external",
  "filter", "fixed", "flat", "fvec2", "fvec3", "fvec4", "goto", "half",
  "hvec2", "hvec3", "hvec4", "inline", "input", "interface", "long",
  "namespace", "noinline", "noperspective", "output", "packed", "partition",
  "patch", "public", "resource", "sample", "short", "sizeof", "static",
  "subroutine", "superp", "template", "this", "typedef", "union", "unsigned",
  "using", "volatile",
]);

function stripHtmlNoise(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, "");
}

function parseDesignFrontmatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const out = {};
  let section = null;
  for (const rawLine of m[1].split("\n")) {
    const line = rawLine.replace(/\s+#.*$/, "");
    if (!line.trim()) continue;
    const sec = line.match(/^([A-Za-z0-9_-]+):\s*$/);
    if (sec) {
      section = sec[1];
      out[section] = {};
      continue;
    }
    const kv = line.match(/^\s+([A-Za-z0-9_-]+):\s*(.+?)\s*$/);
    if (kv && section) {
      let val = kv[2];
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      out[section][kv[1]] = val;
    }
  }
  return out;
}

function parseCssBlockVars(css, selectorRe) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const vars = {};
  const m = clean.match(selectorRe);
  if (!m) return vars;
  const body = m[1];
  for (const dm of body.matchAll(/--([a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g)) {
    vars[dm[1]] = dm[2].replace(/\s+/g, " ").trim();
  }
  return vars;
}

function checkMetadata() {
  const pages = ["index.html", "site/animated.html", "site/directions.html", "compare/index.html"];
  const errs = [];
  for (const rel of pages) {
    if (!exists(rel)) {
      errs.push(`${rel}: missing`);
      continue;
    }
    const html = read(rel);
    if (!/^<!doctype html>/i.test(html.trimStart())) errs.push(`${rel}: missing doctype`);
    if (!/<html[^>]*\blang="en"/i.test(html)) errs.push(`${rel}: missing lang="en"`);
    const titles = [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)];
    if (titles.length !== 1 || !titles[0][1].trim()) errs.push(`${rel}: expected 1 non-empty <title>`);
    const descs = [...html.matchAll(/<meta[^>]*name="description"[^>]*content="([^"]*)"/gi)];
    if (descs.length !== 1 || !descs[0][1].trim()) errs.push(`${rel}: expected 1 non-empty description`);
    if (titles[0] && descs[0] && titles[0][1].trim() === descs[0][1].trim()) {
      errs.push(`${rel}: title matches description`);
    }
    const vp = html.match(/<meta[^>]*name="viewport"[^>]*content="([^"]*)"/i)?.[1] || "";
    if (!vp) errs.push(`${rel}: missing viewport`);
    if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0+)?\b/i.test(vp)) errs.push(`${rel}: viewport caps zoom`);
    if (!/<meta[^>]*name="color-scheme"/i.test(html)) errs.push(`${rel}: missing color-scheme`);
    if (!/<link[^>]*rel="icon"/i.test(html)) errs.push(`${rel}: missing favicon`);
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.simpleicons\.org|iconify\.design/i.test(html)) {
      errs.push(`${rel}: external font/icon CDN URL`);
    }
  }

  const idx = read("index.html");
  const canonical = idx.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i)?.[1];
  const ogUrl = idx.match(/<meta[^>]*property="og:url"[^>]*content="([^"]+)"/i)?.[1];
  const ogImg = idx.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i)?.[1];
  const twImg = idx.match(/<meta[^>]*name="twitter:image"[^>]*content="([^"]+)"/i)?.[1];
  if (!canonical || canonical !== ogUrl) errs.push("index.html: canonical and og:url must match");
  if (!ogImg || !ogImg.startsWith("https://") || ogImg !== twImg) errs.push("index.html: og:image and twitter:image must match HTTPS URL");
  if (!idx.includes("<!-- AEO:JSONLD:START -->") || !idx.includes("<!-- AEO:JSONLD:END -->")) {
    errs.push("index.html: missing AEO JSON-LD markers");
  }
  const jld = idx.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  if (jld) {
    try {
      const parsed = JSON.parse(jld[1]);
      const raw = JSON.stringify(parsed);
      for (const bad of ["aggregateRating", "reviewCount", "ratingValue", "downloadCount"]) {
        if (raw.includes(bad)) errs.push(`index.html: forbidden JSON-LD key ${bad}`);
      }
    } catch (e) {
      errs.push(`index.html: invalid JSON-LD (${e.message})`);
    }
  }
  const sheets = [...idx.matchAll(/<link[^>]*rel="stylesheet"/gi)].length;
  if (sheets > 2) errs.push(`index.html: ${sheets} stylesheets (max 2)`);

  record("html-metadata", errs.length === 0, errs.length ? errs.join("; ") : "4 pages valid, AEO markers present");
}

function checkHeadings() {
  const pages = ["index.html", "site/animated.html", "site/directions.html", "compare/index.html"];
  const errs = [];
  for (const rel of pages) {
    if (!exists(rel)) continue;
    const html = stripHtmlNoise(read(rel));
    const levels = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
    const h1Count = levels.filter((n) => n === 1).length;
    if (h1Count !== 1) errs.push(`${rel}: ${h1Count} <h1> tags (expected 1)`);
    for (let i = 1; i < levels.length; i += 1) {
      if (levels[i] > levels[i - 1] + 1) {
        errs.push(`${rel}: skipped heading level h${levels[i - 1]} -> h${levels[i]}`);
      }
    }
  }
  record("heading-order", errs.length === 0, errs.length ? errs.join("; ") : "single h1, no skipped levels");
}

function checkA11y() {
  const pages = ["index.html", "site/animated.html", "site/directions.html", "compare/index.html"];
  const errs = [];
  for (const rel of pages) {
    if (!exists(rel)) continue;
    const raw = read(rel);
    const html = stripHtmlNoise(raw);
    if (!/<main\b[^>]*tabindex="-1"/i.test(html)) errs.push(`${rel}: <main> missing tabindex="-1"`);
    if (!/class="skip-link"[^>]*href="#main"/i.test(html)) errs.push(`${rel}: missing skip-link to #main`);
    for (const m of html.matchAll(/<(div|span)\b([^>]*)>/gi)) {
      const attrs = m[2];
      if (/\baria-label=/i.test(attrs) && !/\brole=/i.test(attrs)) {
        errs.push(`${rel}: aria-label on generic <${m[1]}>`);
      }
    }
    for (const m of html.matchAll(/<a\b([^>]*target="_blank"[^>]*)>/gi)) {
      if (!/\brel="[^"]*\bnoopener\b/i.test(m[1])) errs.push(`${rel}: target="_blank" missing rel="noopener"`);
    }
    if (/\son[a-z]+\s*=/i.test(html)) errs.push(`${rel}: inline on* event handler`);
  }
  const idx = read("index.html");
  if (!/<header\b[^>]*data-nav[^>]*data-visible="false"[^>]*\binert\b/i.test(idx)) {
    errs.push("index.html: sticky nav must start hidden and inert");
  }
  if (!/id="toast"[^>]*role="status"/i.test(idx)) {
    errs.push("index.html: missing mounted role=\"status\" toast region");
  }
  record("static-a11y-basics", errs.length === 0, errs.length ? errs.join("; ") : "landmarks, skip links, generic-aria, inert nav OK");
}

function checkLocalRefs() {
  const errs = [];
  const htmlPages = ["index.html", "site/animated.html", "site/directions.html", "site/sticker-sheet.html", "compare/index.html"];
  let checked = 0;

  for (const rel of htmlPages) {
    if (!exists(rel)) continue;
    const raw = read(rel);
    const dir = path.dirname(path.join(ROOT, rel));
    const ids = new Set([...raw.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    const noScripts = raw.replace(/<script\b[\s\S]*?<\/script>/gi, "");

    for (const m of noScripts.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const ref = m[1];
      if (/^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(ref)) continue;
      checked += 1;
      if (ref.startsWith("/")) {
        errs.push(`${rel}: root-relative URL "${ref}"`);
        continue;
      }
      if (ref.startsWith("#")) {
        if (!ids.has(ref.slice(1))) errs.push(`${rel}: broken fragment ${ref}`);
        continue;
      }
      const [filePart, frag] = ref.split("#");
      const cleanFile = filePart.split("?")[0];
      if (cleanFile === "site/assets/og.jpg" || cleanFile === "./site/assets/og.jpg") continue;
      let target = path.resolve(dir, cleanFile);
      if (cleanFile.endsWith("/")) target = path.join(target, "index.html");
      if (target !== ROOT && !target.startsWith(ROOT + path.sep)) {
        errs.push(`${rel}: path escapes root "${ref}"`);
        continue;
      }
      if (!fs.existsSync(target)) {
        errs.push(`${rel}: missing target "${ref}"`);
      } else if (frag && target.endsWith(".html")) {
        const tIds = new Set([...fs.readFileSync(target, "utf8").matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]));
        if (!tIds.has(frag)) errs.push(`${rel}: missing fragment #${frag} in ${cleanFile}`);
      }
    }
  }

  for (const rel of ["site/styles/tokens.css", "site/styles/sheet.css", "site/landing/styles.css"]) {
    if (!exists(rel)) continue;
    const css = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    const dir = path.dirname(path.join(ROOT, rel));
    for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      const ref = m[1];
      if (ref.startsWith("#") || ref.startsWith("data:") || /^https?:/.test(ref)) continue;
      checked += 1;
      if (ref.startsWith("/")) {
        errs.push(`${rel}: root-relative CSS url "${ref}"`);
        continue;
      }
      const target = path.resolve(dir, ref.split("?")[0]);
      if (!fs.existsSync(target)) errs.push(`${rel}: missing CSS asset "${ref}"`);
    }
  }

  const jsFiles = ["site/landing/app.js", "site/landing/family-shader.js", "site/landing/shaders.js", "site/animated.mjs", "site/directions.mjs", "site/sticker-sheet.mjs", "site/catalog-meta.mjs"];
  for (const rel of jsFiles) {
    if (!exists(rel)) continue;
    const js = read(rel);
    const dir = path.dirname(path.join(ROOT, rel));
    if (/\bfetch\(\s*["']\//.test(js)) errs.push(`${rel}: root-relative fetch("/...")`);
    for (const m of js.matchAll(/\bfrom\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g)) {
      const spec = m[1] || m[2];
      if (!spec.startsWith(".")) continue;
      checked += 1;
      const target = path.resolve(dir, spec);
      if (!fs.existsSync(target)) errs.push(`${rel}: missing JS import "${spec}"`);
    }
  }

  record("local-references", errs.length === 0, errs.length ? errs.join("; ") : `${checked} refs resolved, 0 root-relative URLs`);
}

function checkDesignTokens() {
  const errs = [];
  if (!exists("DESIGN.md") || !exists("site/styles/tokens.css")) {
    record("design-token-parity", false, "missing DESIGN.md or site/styles/tokens.css");
    return;
  }
  const fm = parseDesignFrontmatter(read("DESIGN.md"));
  const tokensCss = read("site/styles/tokens.css");
  const rootVars = parseCssBlockVars(tokensCss, /:root\s*\{([\s\S]*?)\n\}/);
  const darkVars = parseCssBlockVars(tokensCss, /html\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/);

  if (!fm) {
    errs.push("DESIGN.md: invalid YAML frontmatter");
  } else {
    for (const group of ["colors", "rounded", "spacing", "typography"]) {
      for (const [k, v] of Object.entries(fm[group] || {})) {
        const cssVal = rootVars[k];
        if (cssVal === undefined) errs.push(`tokens.css :root missing --${k}`);
        else if (cssVal.replace(/\s+/g, " ") !== v.replace(/\s+/g, " ")) {
          errs.push(`--${k} mismatch: DESIGN.md="${v}" vs CSS="${cssVal}"`);
        }
      }
    }
    for (const [k, v] of Object.entries(fm.colorsDark || {})) {
      const cssVal = darkVars[k];
      if (cssVal === undefined) errs.push(`tokens.css dark missing --${k}`);
      else if (cssVal.replace(/\s+/g, " ") !== v.replace(/\s+/g, " ")) {
        errs.push(`dark --${k} mismatch: DESIGN.md="${v}" vs CSS="${cssVal}"`);
      }
    }
  }

  for (const rel of ["site/styles/sheet.css", "site/landing/styles.css"]) {
    const clean = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    const hexes = [...clean.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
    if (hexes.length > 0) errs.push(`${rel}: raw hex outside token owner (${[...new Set(hexes)].join(", ")})`);
  }

  // In tokens.css, strip :root, html[data-theme="dark"], and prefers-contrast token blocks and verify no stray hex.
  const strippedTokens = tokensCss
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/@media\s*\(prefers-contrast:\s*more\)\s*\{[\s\S]*?\n\}/g, "")
    .replace(/:root\s*\{[\s\S]*?\n\}/g, "")
    .replace(/html\[data-theme="dark"\]\s*\{[\s\S]*?\n\}/g, "");
  const strayHex = [...strippedTokens.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
  if (strayHex.length > 0) errs.push(`tokens.css: raw hex outside token blocks (${strayHex.join(", ")})`);

  record("design-token-parity", errs.length === 0, errs.length ? errs.join("; ") : "DESIGN.md matches tokens.css 1:1, 0 stray hex");
}

function checkAntiPatterns() {
  const errs = [];
  for (const rel of ["site/styles/tokens.css", "site/styles/sheet.css", "site/landing/styles.css"]) {
    const css = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    if (/\b100vw\b/.test(css)) errs.push(`${rel}: uses 100vw`);
    if (/\b100vh\b/.test(css)) errs.push(`${rel}: uses 100vh`);
    if (/transition\s*:\s*all\b/i.test(css)) errs.push(`${rel}: uses transition: all`);
    if (/scroll-snap-type\s*:/i.test(css)) errs.push(`${rel}: uses scroll-snap-type`);
    if (/^\s*\.reveal\s*\{[^}]*opacity\s*:\s*0\b/m.test(css)) errs.push(`${rel}: unconditional .reveal { opacity: 0 }`);
  }
  const idx = read("index.html");
  for (const m of idx.matchAll(/<script\b([^>]*\bsrc=[^>]*)>/gi)) {
    if (!/(?:\btype="module"|\bdefer\b|\basync\b)/i.test(m[1])) errs.push("index.html: render-blocking <script src>");
  }
  const appJs = read("site/landing/app.js");
  if (/location\.hash\s*=|replaceState\([^)]*#/m.test(appJs)) errs.push("app.js: mutates location.hash");
  if (/navigator\.webdriver|__playwright|__pw_manual|HeadlessChrome|callPhantom/.test(appJs)) {
    errs.push("app.js: checker-gaming pattern");
  }
  record("anti-patterns-hygiene", errs.length === 0, errs.length ? errs.join("; ") : "no 100vw/100vh/transition-all/hash-write/gaming");
}


// Private repo names and internal codenames are matched by truncated SHA-256 so the
// banned terms themselves never appear in this public repository.
const BANNED_TERM_HASHES = new Set(["9918f0455cefecd7","137e2a55f90ba98a","095b029eb35a9758","693b286515bd1dd0","13d8e677e4660d13","7287afc74731c5aa","e1e487c249d6054d","0facb269d0e1d402"]);
function findBannedTerms(text) {
  const tokens = String(text).toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
  const hits = new Set();
  const h = (t) => crypto.createHash("sha256").update(t).digest("hex").slice(0, 16);
  for (let i = 0; i < tokens.length; i += 1) {
    if (BANNED_TERM_HASHES.has(h(tokens[i]))) hits.add(h(tokens[i]));
    if (i + 1 < tokens.length && BANNED_TERM_HASHES.has(h(tokens[i] + " " + tokens[i + 1]))) hits.add(h(tokens[i] + " " + tokens[i + 1]));
  }
  return [...hits];
}

function checkForbiddenStrings() {
  const errs = [];
  const files = [
    "index.html", "index.md", "setup.md", "llms.txt", "robots.txt", "sitemap.xml",
    "compare/index.html", "DESIGN.md", "CONTRIBUTING.md",
    "site/animated.html", "site/animated.mjs", "site/directions.html", "site/directions.mjs",
    "site/sticker-sheet.html", "site/sticker-sheet.mjs", "site/catalog-meta.mjs", "site/server.mjs",
    "site/styles/tokens.css", "site/styles/sheet.css",
    "site/landing/styles.css", "site/landing/app.js", "site/landing/shaders.js", "site/landing/family-shader.js",
  ];
  const patterns = [
    { name: "local-path", re: /(?:\/Users\/|\/home\/)[A-Za-z0-9_.-]+/ },
    { name: "corp-email", re: /@google\.com\b/i },
    { name: "internal-handle", re: /@matteodotsui|\/@zuck|\/@mosseri/i },
    { name: "curl-pipe-bash", re: /curl\b[^|\n]*\|\s*(?:ba)?sh\b/i },
  ];
  for (const rel of files) {
    if (!exists(rel)) continue;
    const text = read(rel);
    for (const p of patterns) {
      if (p.re.test(text)) errs.push(`${rel}: matched ${p.name}`);
    }
    const banned = findBannedTerms(text);
    if (banned.length) errs.push(`${rel}: matched private name or codename (${banned.join(", ")})`);
  }
  // Check visible HTML copy for rubric codes L-09..L-62.
  for (const rel of ["index.html", "site/animated.html", "site/directions.html", "compare/index.html"]) {
    if (!exists(rel)) continue;
    const vis = stripHtmlNoise(read(rel));
    if (/\bL-(?:0[9]|[1-5]\d|6[0-2])\b/.test(vis)) errs.push(`${rel}: leaked rubric code`);
    if (/\b(?:lorem ipsum|TODO:|FIXME:|\[Company Name\]|\{\{)\b/i.test(vis)) errs.push(`${rel}: placeholder residue`);
  }
  record("forbidden-strings", errs.length === 0, errs.length ? errs.join("; ") : `${files.length} files clean`);
}

function checkGlsl() {
  const errs = [];
  let blocks = 0;
  for (const rel of ["site/landing/shaders.js", "site/landing/family-shader.js"]) {
    if (!exists(rel)) continue;
    const src = read(rel);
    for (const m of src.matchAll(/`([\s\S]*?)`/g)) {
      if (!/\bvoid\s+main\s*\(/.test(m[1]) || !/\b(?:gl_FragColor|gl_Position)\b/.test(m[1])) continue;
      blocks += 1;
      const clean = m[1].replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
      for (const tok of clean.matchAll(/\b([a-zA-Z_][a-zA-Z0-9_]*)\b/g)) {
        if (GLSL_RESERVED.has(tok[1])) errs.push(`${rel}: reserved GLSL word "${tok[1]}"`);
      }
    }
  }
  record("glsl-reserved-words", errs.length === 0, errs.length ? errs.join("; ") : `${blocks} shader blocks clean`);
}

function checkPackageFiles() {
  const pkg = JSON.parse(read("package.json"));
  const files = Array.isArray(pkg.files) ? pkg.files : [];
  const forbidden = files.filter((f) => /^(?:site|tools|scripts|test|skills|compare|docs|\.github)(?:\/|$)|^(?:index\.(?:html|md)|setup\.md|llms\.txt|robots\.txt|sitemap\.xml|check\.mjs|DESIGN\.md|CONTRIBUTING\.md)$/.test(f));
  const missing = files.filter((f) => !exists(f));
  const ok = files.length > 0 && forbidden.length === 0 && missing.length === 0;
  record(
    "package-files-allowlist",
    ok,
    ok
      ? `${files.length} library entries, 0 site/tooling leaks`
      : `package.json#files issues: leaks=${JSON.stringify(forbidden)} missing=${JSON.stringify(missing)}`,
  );
}

function checkBudget() {
  const core = ["index.html", "site/styles/tokens.css", "site/landing/styles.css", "site/landing/app.js"];
  let total = 0;
  for (const rel of core) total += fs.statSync(path.join(ROOT, rel)).size;
  const kib = total / 1024;
  const ok = kib <= 160;
  record("core-byte-budget", ok, `${kib.toFixed(1)} KiB / 160.0 KiB`);
}

checkMetadata();
checkHeadings();
checkA11y();
checkLocalRefs();
checkDesignTokens();
checkAntiPatterns();
checkForbiddenStrings();
checkGlsl();
checkPackageFiles();
checkBudget();

const failed = results.filter((r) => !r.ok);
if (JSON_MODE) {
  console.log(JSON.stringify({ passed: failed.length === 0, results }, null, 2));
} else {
  for (const r of results) {
    console.log(`${r.ok ? "PASS" : "FAIL"} ${r.check}: ${r.detail}`);
  }
  console.log(`GATE: ${failed.length === 0 ? "PASS" : `FAIL ${failed.length}`}`);
}
process.exit(failed.length === 0 ? 0 : 1);
