// Open Icon Library — landing page runtime (zero dependencies).
import {
  CATEGORY_ORDER,
  SET_ORDER,
  categoryOf,
  getSvgMeta,
  initTheme,
  parseIconSvg,
} from "../catalog-meta.mjs";
import { mountShader } from "./family-shader.js";
import { FOOTER_FRAG, HERO_FRAG } from "./shaders.js";

const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

// Instant scroll during keyboard Tab navigation so focus jumps without lag.
window.addEventListener("keydown", (e) => {
  if (e.key === "Tab") document.documentElement.style.scrollBehavior = "auto";
});
const restoreSmooth = () => {
  document.documentElement.style.scrollBehavior = "";
};
window.addEventListener("pointerdown", restoreSmooth, { passive: true });
window.addEventListener("wheel", restoreSmooth, { passive: true });

// ---- Shaders (Light & Dark adaptive palettes) ----
function shaderPalette(isDark, kind) {
  if (isDark) {
    return kind === "hero"
      ? { colorA: "#1d4ed8", colorB: "#63afff", bg: "#0f0f0f", intensity: 0.36, isDark: true }
      : { colorA: "#1d4ed8", colorB: "#63afff", bg: "#0f0f0f", intensity: 0.62, isDark: true };
  }
  return kind === "hero"
    ? { colorA: "#1d4ed8", colorB: "#63afff", bg: "#ffffff", intensity: 0.24, isDark: false }
    : { colorA: "#1d4ed8", colorB: "#63afff", bg: "#ffffff", intensity: 0.34, isDark: false };
}

const initialDark = document.documentElement.dataset.theme === "dark";
const heroHost = document.getElementById("hero-shader");
const footerHost = document.getElementById("footer-shader");

const heroShader = mountShader({
  host: heroHost,
  fragment: HERO_FRAG,
  ...shaderPalette(initialDark, "hero"),
  angle: -0.38,
  defer: false,
  stillTime: 5.2,
  pointerTarget: document.getElementById("top"),
});

const footerShader = mountShader({
  host: footerHost,
  fragment: FOOTER_FRAG,
  ...shaderPalette(initialDark, "footer"),
  angle: -0.38,
  defer: true,
  stillTime: 7.8,
  pointerTarget: document.getElementById("footer"),
});

// ---- Theme toggle (pre-paint oil-theme synced across all toggles) ----
initTheme(document.querySelectorAll(".js-theme-toggle"));
window.addEventListener("oil-theme-change", (e) => {
  const isDark = e.detail?.theme === "dark";
  heroShader.setPalette(shaderPalette(isDark, "hero"));
  footerShader.setPalette(shaderPalette(isDark, "footer"));
});

// ---- Synchronized hero entrance (single fail-open barrier) ----
const fontsReady = (document.fonts && document.fonts.ready)
  ? document.fonts.ready.catch(() => {})
  : Promise.resolve();
const failOpenHero = new Promise((r) => setTimeout(r, 600));
Promise.race([Promise.all([fontsReady, heroShader.ready]), failOpenHero]).then(() => {
  document.documentElement.classList.add("hero-done");
});

// ---- Post-hero frosted sticky nav (hidden + inert over hero and footer) ----
const navEl = document.querySelector("[data-nav]");
const heroEl = document.getElementById("top");
const footerEl = document.getElementById("footer");
const brandLink = document.getElementById("nav-brand-link");
const h1El = document.getElementById("hero-heading");

let navShown = false;
function updateNav() {
  if (!navEl || !heroEl || !footerEl) return;
  const heroBottom = heroEl.getBoundingClientRect().bottom;
  const footerTop = footerEl.getBoundingClientRect().top;
  // Match scroll-padding-block-start (76px) so jumping straight to #browse shows the sticky nav.
  const pastHero = navShown ? heroBottom <= 108 : heroBottom <= 96;
  const beforeFooter = footerTop > 64;
  const next = pastHero && beforeFooter;
  if (next !== navShown) {
    navShown = next;
    navEl.dataset.visible = String(next);
    navEl.inert = !next;
  }
}

brandLink?.addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: reducedMq.matches ? "auto" : "smooth" });
  h1El?.focus({ preventScroll: true });
});

// ---- Scroll reveals (fail-open, never trapped invisible) ----
const revealEls = [...document.querySelectorAll(".reveal")];
function markVisibleInView() {
  const limit = window.innerHeight * 0.98;
  for (const el of revealEls) {
    if (el.classList.contains("is-visible")) continue;
    const r = el.getBoundingClientRect();
    if (r.top < limit && r.bottom > -40) el.classList.add("is-visible");
  }
}
if (!reducedMq.matches && "IntersectionObserver" in window) {
  const rio = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          rio.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.05 }
  );
  for (const el of revealEls) rio.observe(el);
  window.setTimeout(() => {
    for (const el of revealEls) el.classList.add("is-visible");
    rio.disconnect();
  }, 2200);
} else {
  for (const el of revealEls) el.classList.add("is-visible");
}

// ---- Footer 3-layer scroll parallax (0px under reduced motion or <= 1120px) ----
const footerSel = document.getElementById("footer-sel");
const footerTweak = document.getElementById("footer-tweak");
const footerBand = document.getElementById("footer-band");

function updateParallax() {
  if (!footerEl || !footerSel || !footerTweak || !footerBand) return;
  if (reducedMq.matches || window.innerWidth <= 1120) {
    footerSel.style.transform = "";
    footerTweak.style.transform = "";
    footerBand.style.transform = "";
    return;
  }
  const rect = footerEl.getBoundingClientRect();
  const vh = window.innerHeight || 900;
  const total = Math.max(1, rect.height);
  const progress = Math.max(0, Math.min(1, (vh - rect.top) / total));
  if (progress >= 0.995 || progress <= 0) {
    footerSel.style.transform = "";
    footerTweak.style.transform = "";
    footerBand.style.transform = "";
    return;
  }
  const lag = 1 - progress;
  footerSel.style.transform = `translate3d(0, ${(lag * 32).toFixed(1)}px, 0)`;
  footerTweak.style.transform = `translate3d(0, ${(-lag * 22).toFixed(1)}px, 0)`;
  footerBand.style.transform = `translate3d(0, ${(lag * 20).toFixed(1)}px, 0)`;
}

let scrollRaf = 0;
function onScrollOrResize() {
  updateNav();
  if (!scrollRaf) {
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      markVisibleInView();
      updateParallax();
    });
  }
}
window.addEventListener("scroll", onScrollOrResize, { passive: true });
window.addEventListener("resize", onScrollOrResize, { passive: true });
updateNav();
markVisibleInView();
updateParallax();

// ---- Interactive cycling typographic pill in hero ----
const PILL_WORDS = ["SVG", "React", "animated", "24px"];
const tokenBtn = document.getElementById("hero-token");
const tokenText = document.getElementById("hero-token-text");
const pauseBtn = document.getElementById("hero-pause-btn");
const pauseIcon = document.getElementById("hero-pause-icon");

let pillIndex = 0;
let pillHovered = false;
let pillFocused = false;
let pillInView = true;
let pillUserPaused = false;
let pillTimer = 0;

function measurePillWidth(word) {
  if (!tokenBtn) return null;
  const probe = document.createElement("span");
  probe.className = "token-measure";
  probe.textContent = word;
  tokenBtn.parentElement.append(probe);
  const w = Math.ceil(probe.getBoundingClientRect().width);
  probe.remove();
  return w;
}

function setPillWord(nextIndex, animate = true) {
  if (!tokenBtn || !tokenText) return;
  pillIndex = (nextIndex + PILL_WORDS.length) % PILL_WORDS.length;
  const word = PILL_WORDS[pillIndex];
  const w = measurePillWidth(word);
  if (w) tokenBtn.style.width = `${w}px`;
  if (!animate || reducedMq.matches) {
    tokenText.textContent = word;
    tokenText.classList.remove("is-out");
    return;
  }
  tokenText.classList.add("is-out");
  window.setTimeout(() => {
    tokenText.textContent = word;
    tokenText.classList.remove("is-out");
  }, 150);
}

function canCyclePill() {
  return !reducedMq.matches && !pillHovered && !pillFocused && !pillUserPaused && pillInView && !document.hidden;
}

function schedulePill(delay = 3600) {
  window.clearTimeout(pillTimer);
  pillTimer = 0;
  if (!canCyclePill()) return;
  pillTimer = window.setTimeout(() => {
    if (!canCyclePill()) return;
    setPillWord(pillIndex + 1, true);
    schedulePill(3400);
  }, delay);
}

fontsReady.then(() => {
  setPillWord(0, false);
  schedulePill(3800);
});
window.addEventListener("resize", () => setPillWord(pillIndex, false), { passive: true });
tokenBtn?.addEventListener("click", () => {
  setPillWord(pillIndex + 1, true);
  schedulePill(4200);
});
tokenBtn?.addEventListener("pointerenter", () => { pillHovered = true; schedulePill(); });
tokenBtn?.addEventListener("pointerleave", () => { pillHovered = false; schedulePill(2600); });
tokenBtn?.addEventListener("focus", () => { pillFocused = true; schedulePill(); });
tokenBtn?.addEventListener("blur", () => { pillFocused = false; schedulePill(2600); });
document.addEventListener("visibilitychange", () => schedulePill(2800));
reducedMq.addEventListener("change", () => {
  schedulePill(3000);
  updateParallax();
});

if (heroEl && "IntersectionObserver" in window) {
  new IntersectionObserver((entries) => {
    pillInView = Boolean(entries[0]?.isIntersecting);
    schedulePill(2800);
  }, { threshold: 0.1 }).observe(heroEl);
}

pauseBtn?.addEventListener("click", () => {
  pillUserPaused = !pillUserPaused;
  pauseBtn.setAttribute("aria-pressed", String(pillUserPaused));
  const pauseLabel = document.getElementById("hero-pause-label");
  if (pauseLabel) pauseLabel.textContent = pillUserPaused ? "Resume headline" : "Pause headline";
  pauseIcon?.setAttribute("href", pillUserPaused ? "#ic-play" : "#ic-pause");
  schedulePill(2200);
});

// ---- Toast & clipboard copy ----
const toastEl = document.getElementById("toast");
let toastTimer = 0;
function announce(message) {
  if (!toastEl) return;
  toastEl.textContent = "";
  requestAnimationFrame(() => {
    toastEl.textContent = message;
    toastEl.classList.add("is-open");
  });
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("is-open");
  }, 2600);
}

async function copyString(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function flashCopyBtn(btn, labelText) {
  if (!btn) return;
  btn.dataset.copied = "true";
  const origAria = btn.dataset.origAria || btn.getAttribute("aria-label") || "";
  if (origAria) {
    btn.dataset.origAria = origAria;
    btn.setAttribute("aria-label", "Copied");
  }
  if (labelText) {
    const origText = btn.dataset.origText || btn.textContent;
    btn.dataset.origText = origText;
    btn.textContent = "Copied";
  }
  window.clearTimeout(btn._copyT);
  btn._copyT = window.setTimeout(() => {
    delete btn.dataset.copied;
    if (origAria) btn.setAttribute("aria-label", origAria);
    if (labelText && btn.dataset.origText) btn.textContent = btn.dataset.origText;
  }, 1500);
}

for (const btn of document.querySelectorAll("[data-copy]")) {
  btn.addEventListener("click", async () => {
    const box = btn.closest(".path-cmd");
    // Prefer the exact source command (newline-joined); fall back to one line per .t-cmd row.
    const explicit = btn.getAttribute("data-copy-text");
    const lines = explicit
      ? explicit.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
      : [...(box?.querySelectorAll(".t-cmd") || [])].map((n) => n.textContent.trim()).filter(Boolean);
    const cmd = lines.join("\n");
    if (!cmd) return;
    const ok = await copyString(cmd);
    if (ok) {
      flashCopyBtn(btn, false);
      announce("Command copied to clipboard");
    } else {
      announce("Could not copy command");
    }
  });
}

// ---- Lazy-loaded animation engine (keeps hero initial JS lean) ----
let enginePromise = null;
function loadEngine() {
  if (!enginePromise) {
    enginePromise = Promise.all([
      import("../engine/player.mjs"),
      import("../engine/stories.mjs"),
    ])
      .then(([playerMod, storiesMod]) => ({
        player: new playerMod.IconMotionPlayer(storiesMod.ICON_STORIES),
        stories: storiesMod.ICON_STORIES,
      }))
      .catch((err) => {
        enginePromise = null;
        throw err;
      });
  }
  return enginePromise;
}

function svgMarkupFor(icon, size) {
  return icon.compactSvg && size <= 16 ? icon.compactSvg : icon.svg;
}

// ---- Shared catalog state ----
const iconByName = new Map();
const browserState = {
  icons: [],
  query: "",
  groupBy: "set",
  groupId: "all",
  size: 24,
  strokeWidth: 2,
  animateHover: false,
  selected: null,
};

// ---- Hero interactive keyline stage ----
const stageEls = {
  name: document.getElementById("stage-name"),
  spec: document.getElementById("stage-spec"),
  board: document.getElementById("draft-board"),
  glyph: document.getElementById("draft-glyph"),
  sizes: document.getElementById("stage-sizes"),
  story: document.getElementById("stage-story"),
  importCode: document.getElementById("stage-import"),
  copyBtn: document.getElementById("stage-copy-btn"),
  playBtn: document.getElementById("stage-play-btn"),
  keylinesBtn: document.getElementById("stage-keylines-btn"),
  strip: document.getElementById("stage-strip"),
};

const HERO_FALLBACK_COPY = {
  "pen-tool": { title: "Vector pen nib", body: "steps left, touches down, and drafts a smooth curve straight from its tip.", rung: 2 },
  bell: { title: "Bell", body: "clapper launches first on a brisk spring and drives the shell 55 ms later.", rung: 1 },
  aperture: { title: "Camera iris", body: "six flat blades swirl closed to a pinhole, pause, and open back to rest.", rung: 2 },
  search: { title: "Magnifying glass", body: "lens sweeps left across the frame, pauses, glides right, and settles.", rung: 1 },
  compass: { title: "Compass needle", body: "outer bezel holds steady while the needle swings and locks onto North.", rung: 1 },
  "paper-plane": { title: "Paper plane", body: "banks out top-right while a fresh copy glides in from the left edge.", rung: 1 },
  "folder-open": { title: "Open folder", body: "sheet lifts out from behind the front pocket and stays lifted while hovered.", rung: 2 },
  "shield-check": { title: "Verified shield", body: "checkmark tip draws back partway, pauses, and strikes up again.", rung: 3 },
};

let activeHeroIcon = "pen-tool";
let heroDispose = null;

async function playHeroGlyph() {
  if (!stageEls.glyph || !stageEls.board) return;
  let engine;
  try {
    engine = await loadEngine();
  } catch {
    return;
  }
  const { player, stories } = engine;
  if (!heroDispose) {
    heroDispose = player.bindHost(stageEls.board, stageEls.glyph, activeHeroIcon);
  }
  const st = stories[activeHeroIcon];
  if (st && stageEls.spec) {
    stageEls.spec.textContent = `24×24 · 2.0u · Rung ${st.rung} · ${st.duration} ms`;
  }
  player.playSlot(stageEls.glyph, { restart: true, releaseAfterHold: true });
}

function selectHeroGlyph(name, { shouldPlay = false } = {}) {
  const icon = iconByName.get(name);
  if (!icon || !stageEls.glyph) return;
  activeHeroIcon = name;
  if (heroDispose) {
    heroDispose();
    heroDispose = null;
  }

  const big = parseIconSvg(icon.svg, { size: 24, strokeWidth: 2 });
  if (big) stageEls.glyph.replaceChildren(big);

  for (const cell of stageEls.sizes?.querySelectorAll(".stage-size-cell") || []) {
    const sz = Number(cell.dataset.sz || 24);
    const small = parseIconSvg(svgMarkupFor(icon, sz), { size: sz, strokeWidth: 2 });
    const oldSvg = cell.querySelector("svg");
    if (small && oldSvg) oldSvg.replaceWith(small);
  }

  const meta = getSvgMeta(icon.svg);
  const fb = HERO_FALLBACK_COPY[name];
  if (stageEls.name) stageEls.name.textContent = name;
  if (stageEls.spec) {
    const vbShort = meta.viewBox === "0 0 24 24" ? "24×24" : meta.viewBox;
    stageEls.spec.textContent = fb ? `${vbShort} · 2.0u · Rung ${fb.rung}` : `${vbShort} · ${meta.paint}`;
  }
  if (stageEls.board) {
    stageEls.board.setAttribute("aria-label", `Play ${name} animation on 24-unit drafting grid`);
  }
  if (stageEls.story && fb) {
    stageEls.story.replaceChildren();
    const strong = document.createElement("strong");
    strong.textContent = `${fb.title}:`;
    stageEls.story.append(strong, ` ${fb.body}`);
  }
  const alias = icon.aliases?.[0];
  if (stageEls.importCode) {
    stageEls.importCode.textContent = alias
      ? `import { ${alias} } from "@phil8-li/open-icon-library/react"`
      : `<svg width="24" height="24"><use href="#icon-${name}"></use></svg>`;
  }

  for (const btn of stageEls.strip?.querySelectorAll(".stage-pick") || []) {
    btn.setAttribute("aria-pressed", String(btn.dataset.heroIcon === name));
  }

  if (shouldPlay && !reducedMq.matches) {
    void playHeroGlyph();
  }
}

stageEls.strip?.addEventListener("click", (e) => {
  const btn = e.target.closest(".stage-pick");
  if (!btn) return;
  selectHeroGlyph(btn.dataset.heroIcon, { shouldPlay: true });
});

stageEls.board?.addEventListener("click", () => {
  if (!reducedMq.matches) void playHeroGlyph();
});
stageEls.board?.addEventListener("pointerenter", (e) => {
  if (e.pointerType !== "touch" && !reducedMq.matches) void playHeroGlyph();
});
stageEls.playBtn?.addEventListener("click", () => {
  if (!reducedMq.matches) void playHeroGlyph();
});
stageEls.keylinesBtn?.addEventListener("click", () => {
  const on = stageEls.board?.dataset.keylines !== "false";
  if (stageEls.board) stageEls.board.dataset.keylines = String(!on);
  stageEls.keylinesBtn.setAttribute("aria-pressed", String(!on));
});
stageEls.copyBtn?.addEventListener("click", async () => {
  const code = stageEls.importCode?.textContent?.trim();
  if (!code) return;
  if (await copyString(code)) {
    flashCopyBtn(stageEls.copyBtn, false);
    announce("Import snippet copied");
  }
});

// ---- Unified 175-icon browser ----
const bEls = {
  search: document.getElementById("icon-search"),
  group: document.getElementById("icon-group"),
  sizeSeg: document.getElementById("size-seg"),
  strokeSeg: document.getElementById("stroke-seg"),
  animateToggle: document.getElementById("animate-toggle"),
  count: document.getElementById("icon-count"),
  groups: document.getElementById("icon-groups"),
  inspector: document.getElementById("inspector"),
  inspPreview: document.getElementById("insp-preview"),
  inspTrueRow: document.getElementById("insp-true-row"),
  inspName: document.getElementById("insp-name"),
  inspFacts: document.getElementById("insp-facts"),
  inspAlias: document.getElementById("insp-alias"),
  copyNameBtn: document.getElementById("copy-name-btn"),
  copyReactBtn: document.getElementById("copy-react-btn"),
  copySvgBtn: document.getElementById("copy-svg-btn"),
  inspCloseBtn: document.getElementById("insp-close-btn"),
};

let browserDisposers = [];
let inspDispose = null;
let loadedEngine = null;
let semanticSearch = null;
let searchPromise = null;

function loadSemanticSearch() {
  if (semanticSearch) return Promise.resolve(semanticSearch);
  if (!searchPromise) {
    searchPromise = Promise.all([
      import("../../search.mjs"),
      fetch(new URL("../../semantics.json", import.meta.url)).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }),
    ])
      .then(([mod, data]) => {
        semanticSearch = mod.createIconSearch(data);
        if (browserState.query.trim()) renderBrowser();
        return semanticSearch;
      })
      .catch(() => {
        searchPromise = null;
        return null;
      });
  }
  return searchPromise;
}

function clearBrowserAnim() {
  for (const d of browserDisposers) d();
  browserDisposers = [];
}

function matchesGroupFilter(icon) {
  if (browserState.groupId === "all") return true;
  if (browserState.groupBy === "set") return icon.set === browserState.groupId;
  if (browserState.groupBy === "category") return categoryOf(icon) === browserState.groupId;
  return true;
}

function getFilteredIcons() {
  const raw = browserState.query.trim();
  const q = raw.toLowerCase();
  const substringMatches = browserState.icons.filter((icon) => {
    if (!matchesGroupFilter(icon)) return false;
    if (!q) return true;
    if (icon.name.toLowerCase().includes(q)) return true;
    if (icon.set.toLowerCase().includes(q)) return true;
    return (icon.aliases || []).some((a) => a.toLowerCase().includes(q));
  });
  if (!q || !semanticSearch) return substringMatches;

  let matches;
  if (browserState.groupBy === "set" && browserState.groupId !== "all") {
    matches = [];
    for (const cat of CATEGORY_ORDER) {
      for (const match of semanticSearch(raw, { limit: 50, category: cat.id })) {
        const icon = iconByName.get(match.id);
        if (icon && matchesGroupFilter(icon)) matches.push(match);
      }
    }
    matches.sort(
      (a, b) =>
        b.score - a.score ||
        (a.record.sameAs ? 1 : 0) - (b.record.sameAs ? 1 : 0) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    );
  } else {
    const opts = { limit: 50 };
    if (browserState.groupBy === "category" && browserState.groupId !== "all") {
      opts.category = browserState.groupId;
    }
    matches = semanticSearch(raw, opts);
  }
  const seen = new Set();
  const combined = [];
  for (const match of matches) {
    const icon = iconByName.get(match.id);
    if (icon && matchesGroupFilter(icon) && !seen.has(icon.name)) {
      seen.add(icon.name);
      combined.push(icon);
    }
  }
  for (const icon of substringMatches) {
    if (!seen.has(icon.name)) {
      seen.add(icon.name);
      combined.push(icon);
    }
  }
  return combined;
}

function groupIcons(list) {
  if (browserState.query.trim() && semanticSearch) {
    return list.length ? [{ id: "matches", title: "Best matches", items: list }] : [];
  }
  if (browserState.groupBy === "alpha") {
    return list.length ? [{ id: "all", title: "All icons (A–Z)", items: list }] : [];
  }
  const order = browserState.groupBy === "set" ? SET_ORDER : CATEGORY_ORDER;
  return order
    .map((g) => ({
      ...g,
      items: list.filter((icon) =>
        browserState.groupBy === "set" ? icon.set === g.id : categoryOf(icon) === g.id
      ),
    }))
    .filter((g) => g.items.length > 0);
}

const iconPlural = new Intl.PluralRules("en-US");
function formatIconCount(shown, total) {
  const unit = iconPlural.select(shown) === "one" ? "icon" : "icons";
  return shown === total ? `${total} ${unit}` : `${shown} of ${total} icons`;
}

function updateInspector() {
  if (inspDispose) {
    inspDispose();
    inspDispose = null;
  }
  const icon = browserState.selected;
  if (!icon || !bEls.inspector) {
    if (bEls.inspector) bEls.inspector.hidden = true;
    return;
  }
  bEls.inspector.hidden = false;

  const big = parseIconSvg(svgMarkupFor(icon, 32), {
    size: 32,
    strokeWidth: browserState.strokeWidth,
  });
  bEls.inspPreview.replaceChildren();
  if (big) bEls.inspPreview.append(big);
  bEls.inspPreview.setAttribute("aria-label", `Replay ${icon.name} preview`);

  bEls.inspTrueRow.replaceChildren();
  for (const s of [16, 20, 24]) {
    const el = parseIconSvg(svgMarkupFor(icon, s), {
      size: s,
      strokeWidth: browserState.strokeWidth,
    });
    if (el) bEls.inspTrueRow.append(el);
  }

  const meta = getSvgMeta(svgMarkupFor(icon, browserState.size));
  bEls.inspName.textContent = icon.name;
  const facts = [
    `set: ${icon.set}`,
    `source: ${icon.source}`,
    `paint: ${meta.paint}`,
    `viewBox: ${meta.viewBox}`,
    icon.compactSvg ? "has 16 px compact master" : null,
  ].filter(Boolean);
  bEls.inspFacts.textContent = facts.join(" · ");

  if (icon.aliases && icon.aliases.length > 0) {
    bEls.inspAlias.textContent = `React: ${icon.aliases.join(", ")} · Sprite: #icon-${icon.name}`;
    bEls.copyReactBtn.hidden = false;
  } else {
    bEls.inspAlias.textContent = `SVG & sprite only (no React export) · Sprite: #icon-${icon.name}`;
    bEls.copyReactBtn.hidden = true;
  }

  if (loadedEngine && !reducedMq.matches) {
    inspDispose = loadedEngine.player.bindHost(bEls.inspPreview, bEls.inspPreview, icon.name);
  }
}

function renderBrowser() {
  const focusedIcon =
    document.activeElement instanceof Element && bEls.groups.contains(document.activeElement)
      ? document.activeElement.closest(".icon-tile")?.dataset.icon ?? null
      : null;
  clearBrowserAnim();
  const filtered = getFilteredIcons();
  const groups = groupIcons(filtered);

  if (bEls.count) {
    bEls.count.textContent = formatIconCount(filtered.length, browserState.icons.length);
  }
  bEls.groups.replaceChildren();
  bEls.groups.style.setProperty("--icon-size", `${browserState.size}px`);

  if (groups.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No icons match that filter.";
    bEls.groups.append(empty);
    return;
  }

  let restoreFocus = null;
  const frag = document.createDocumentFragment();
  for (const group of groups) {
    const wrap = document.createElement("div");
    wrap.className = "icon-group";

    const head = document.createElement("div");
    head.className = "icon-group-head";

    const title = document.createElement("h3");
    title.className = "icon-group-title";
    title.textContent = group.title;

    const cnt = document.createElement("span");
    cnt.className = "icon-group-count";
    cnt.textContent = String(group.items.length);

    head.append(title, cnt);

    const grid = document.createElement("div");
    grid.className = "icon-grid";

    for (const icon of group.items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "icon-tile";
      btn.dataset.icon = icon.name;
      btn.dataset.fxHost = "true";
      const isSelected = browserState.selected?.name === icon.name;
      btn.setAttribute("aria-pressed", String(isSelected));
      if (icon.compactSvg && browserState.size <= 16) {
        btn.dataset.compact = "true";
      }

      const slot = document.createElement("span");
      slot.className = "icon-slot";
      slot.setAttribute("aria-hidden", "true");
      const svg = parseIconSvg(svgMarkupFor(icon, browserState.size), {
        size: browserState.size,
        strokeWidth: browserState.strokeWidth,
      });
      if (svg) slot.append(svg);

      const label = document.createElement("span");
      label.className = "icon-label";
      label.textContent = icon.name;

      btn.append(slot, label);

      if (browserState.animateHover && loadedEngine) {
        browserDisposers.push(loadedEngine.player.bindHost(btn, slot, icon.name));
      }

      btn.addEventListener("click", () => {
        browserState.selected = icon;
        for (const prev of bEls.groups.querySelectorAll('.icon-tile[aria-pressed="true"]')) {
          prev.setAttribute("aria-pressed", "false");
        }
        btn.setAttribute("aria-pressed", "true");
        updateInspector();
        if (browserState.animateHover && loadedEngine && !reducedMq.matches) {
          loadedEngine.player.playSlot(slot, { restart: true, releaseAfterHold: true });
        }
      });

      if (focusedIcon && icon.name === focusedIcon) restoreFocus = btn;
      grid.append(btn);
    }

    wrap.append(head, grid);
    frag.append(wrap);
  }
  bEls.groups.append(frag);
  restoreFocus?.focus({ preventScroll: true });
}

bEls.search?.addEventListener("focus", () => {
  void loadSemanticSearch();
});

bEls.search?.addEventListener("input", () => {
  browserState.query = bEls.search.value;
  if (browserState.query.trim()) void loadSemanticSearch();
  renderBrowser();
});

bEls.group?.addEventListener("change", () => {
  const [by, id] = bEls.group.value.split(":");
  browserState.groupBy = by;
  browserState.groupId = id;
  renderBrowser();
});

bEls.sizeSeg?.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-size]");
  if (!btn) return;
  browserState.size = Number(btn.dataset.size);
  for (const b of bEls.sizeSeg.querySelectorAll("button")) {
    b.setAttribute("aria-pressed", String(b === btn));
  }
  renderBrowser();
  updateInspector();
});

bEls.strokeSeg?.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-stroke]");
  if (!btn) return;
  browserState.strokeWidth = Number(btn.dataset.stroke);
  for (const b of bEls.strokeSeg.querySelectorAll("button")) {
    b.setAttribute("aria-pressed", String(b === btn));
  }
  renderBrowser();
  updateInspector();
});

bEls.animateToggle?.addEventListener("click", async () => {
  const next = !browserState.animateHover;
  browserState.animateHover = next;
  bEls.animateToggle.setAttribute("aria-checked", String(next));
  if (next && !loadedEngine) {
    try {
      loadedEngine = await loadEngine();
    } catch {
      if (browserState.animateHover === next) {
        browserState.animateHover = false;
        bEls.animateToggle.setAttribute("aria-checked", "false");
        announce("Could not load animation engine");
      }
      return;
    }
    if (browserState.animateHover !== next) return;
  }
  renderBrowser();
  updateInspector();
  announce(next ? "Hover animations enabled" : "Hover animations disabled");
});

bEls.inspPreview?.addEventListener("click", async () => {
  if (!browserState.selected || reducedMq.matches) return;
  if (!loadedEngine) {
    try {
      loadedEngine = await loadEngine();
    } catch {
      return;
    }
  }
  if (!inspDispose) {
    inspDispose = loadedEngine.player.bindHost(bEls.inspPreview, bEls.inspPreview, browserState.selected.name);
  }
  loadedEngine.player.playSlot(bEls.inspPreview, { restart: true, releaseAfterHold: true });
});

bEls.copyNameBtn?.addEventListener("click", async () => {
  const icon = browserState.selected;
  if (!icon) return;
  if (await copyString(icon.name)) {
    flashCopyBtn(bEls.copyNameBtn, true);
    announce(`Copied ${icon.name}`);
  }
});

bEls.copyReactBtn?.addEventListener("click", async () => {
  const alias = browserState.selected?.aliases?.[0];
  if (!alias) return;
  const snippet = `import { ${alias} } from "@phil8-li/open-icon-library/react"`;
  if (await copyString(snippet)) {
    flashCopyBtn(bEls.copyReactBtn, true);
    announce(`Copied React import for ${alias}`);
  }
});

bEls.copySvgBtn?.addEventListener("click", async () => {
  const icon = browserState.selected;
  if (!icon) return;
  if (await copyString(svgMarkupFor(icon, browserState.size))) {
    flashCopyBtn(bEls.copySvgBtn, true);
    announce(`Copied SVG markup for ${icon.name}`);
  }
});

function closeInspector({ restoreFocus = true } = {}) {
  const prevName = browserState.selected?.name;
  browserState.selected = null;
  for (const el of bEls.groups.querySelectorAll('.icon-tile[aria-pressed="true"]')) {
    el.setAttribute("aria-pressed", "false");
  }
  updateInspector();
  if (restoreFocus && prevName) {
    bEls.groups.querySelector(`.icon-tile[data-icon="${CSS.escape(prevName)}"]`)?.focus?.();
  }
}

bEls.inspCloseBtn?.addEventListener("click", () => closeInspector({ restoreFocus: true }));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && browserState.selected) closeInspector({ restoreFocus: true });
});

// ---- Showcase: live 6 animation sample tiles + 4 direction family previews ----
function hydrateShowcaseSamples() {
  const root = document.getElementById("anim-samples");
  if (!root) return;
  let bound = false;
  const bindAll = async () => {
    if (bound) return;
    bound = true;
    let eng;
    try {
      eng = loadedEngine || (await loadEngine());
    } catch {
      bound = false;
      return;
    }
    loadedEngine = eng;
    for (const btn of root.querySelectorAll(".anim-sample")) {
      const name = btn.dataset.sampleIcon;
      const slot = btn.querySelector(".icon-slot");
      if (name && slot) eng.player.bindHost(btn, slot, name);
    }
  };

  for (const btn of root.querySelectorAll(".anim-sample")) {
    const name = btn.dataset.sampleIcon;
    const icon = iconByName.get(name);
    const slot = btn.querySelector(".icon-slot");
    if (icon && slot) {
      const svg = parseIconSvg(icon.svg, { size: 24, strokeWidth: 2 });
      if (svg) slot.replaceChildren(svg);
    }
    btn.addEventListener("pointerenter", () => void bindAll());
    btn.addEventListener("click", async () => {
      await bindAll();
      if (!reducedMq.matches && slot && loadedEngine) {
        loadedEngine.player.playSlot(slot, { restart: true, releaseAfterHold: true });
      }
    });
  }
}

async function hydrateDirectionPreview() {
  const root = document.getElementById("dir-preview");
  if (!root) return;
  const concepts = ["home", "heart", "bell"];
  const cols = [...root.querySelectorAll("[data-dir-fam]")];
  await Promise.all(
    cols.map(async (col) => {
      const fam = col.dataset.dirFam;
      const box = col.querySelector(".dir-col-glyphs");
      if (!fam || !box) return;
      const svgs = await Promise.all(
        concepts.map(async (id) => {
          try {
            const res = await fetch(`./site/directions/${fam}/${id}.svg`);
            if (!res.ok) return null;
            const text = await res.text();
            return parseIconSvg(text, { size: 24 });
          } catch {
            return null;
          }
        })
      );
      box.replaceChildren(...svgs.filter(Boolean));
    })
  );
}

// ---- Signature Footer interactive inspector ----
const ftEls = {
  sel: document.getElementById("footer-sel"),
  tag: document.getElementById("footer-tag"),
  glyph: document.getElementById("footer-glyph"),
  name: document.getElementById("ft-glyph-name"),
  glyphs: document.getElementById("ft-glyphs"),
  stroke: document.getElementById("ft-stroke"),
  strokeVal: document.getElementById("ft-stroke-val"),
  scale: document.getElementById("ft-scale"),
  scaleVal: document.getElementById("ft-scale-val"),
  keylines: document.getElementById("ft-keylines"),
  play: document.getElementById("ft-play"),
};

const ftState = {
  icon: "pen-tool",
  stroke: 2,
  scale: 100,
  keylines: true,
};
let ftDispose = null;

function renderFooterGlyph() {
  const icon = iconByName.get(ftState.icon);
  if (!ftEls.glyph) return;
  if (ftDispose) {
    ftDispose();
    ftDispose = null;
  }
  const markup = icon ? icon.svg : ftEls.glyph.innerHTML;
  const svg = parseIconSvg(markup, { size: 24, strokeWidth: ftState.stroke });
  if (svg) ftEls.glyph.replaceChildren(svg);
  ftEls.glyph.style.transform = `scale(${(ftState.scale / 100).toFixed(2)})`;
  if (ftEls.name) ftEls.name.textContent = ftState.icon;
  if (ftEls.tag) ftEls.tag.textContent = `${ftState.icon} · 24px`;
  if (ftEls.sel) ftEls.sel.setAttribute("aria-label", `Play ${ftState.icon} animation in footer specimen`);
}

async function playFooterGlyph() {
  if (!ftEls.glyph || !ftEls.sel || reducedMq.matches) return;
  let eng;
  try {
    eng = loadedEngine || (await loadEngine());
  } catch {
    return;
  }
  loadedEngine = eng;
  if (!ftDispose) {
    ftDispose = eng.player.bindHost(ftEls.sel, ftEls.glyph, ftState.icon);
  }
  eng.player.playSlot(ftEls.glyph, { restart: true, releaseAfterHold: true });
}

ftEls.glyphs?.addEventListener("click", (e) => {
  const btn = e.target.closest(".tweak-glyph-btn");
  if (!btn) return;
  ftState.icon = btn.dataset.ftIcon;
  for (const b of ftEls.glyphs.querySelectorAll(".tweak-glyph-btn")) {
    b.setAttribute("aria-pressed", String(b === btn));
  }
  renderFooterGlyph();
  void playFooterGlyph();
});

function syncRangeFill(input) {
  if (!input) return;
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const val = Number(input.value || 0);
  const pct = max > min ? (val - min) / (max - min) : 0;
  input.style.setProperty("--p", pct.toFixed(4));
}
syncRangeFill(ftEls.stroke);
syncRangeFill(ftEls.scale);

ftEls.stroke?.addEventListener("input", () => {
  ftState.stroke = Number(ftEls.stroke.value);
  if (ftEls.strokeVal) ftEls.strokeVal.textContent = `${ftState.stroke.toFixed(2)}u`;
  ftEls.stroke.setAttribute("aria-valuetext", `${ftState.stroke.toFixed(2)} units`);
  syncRangeFill(ftEls.stroke);
  renderFooterGlyph();
});

ftEls.scale?.addEventListener("input", () => {
  ftState.scale = Number(ftEls.scale.value);
  if (ftEls.scaleVal) ftEls.scaleVal.textContent = `${ftState.scale}%`;
  ftEls.scale.setAttribute("aria-valuetext", `${ftState.scale} percent`);
  syncRangeFill(ftEls.scale);
  if (ftEls.glyph) ftEls.glyph.style.transform = `scale(${(ftState.scale / 100).toFixed(2)})`;
});

ftEls.keylines?.addEventListener("click", () => {
  ftState.keylines = !ftState.keylines;
  ftEls.keylines.setAttribute("aria-checked", String(ftState.keylines));
  if (ftEls.sel) ftEls.sel.dataset.keylines = String(ftState.keylines);
});

ftEls.play?.addEventListener("click", () => void playFooterGlyph());
ftEls.sel?.addEventListener("click", () => void playFooterGlyph());

// ---- Load catalog & hydrate interactive regions (fail-open with Retry) ----
const CATALOG_TIMEOUT_MS = 12000;
let catalogLoading = false;

function renderCatalogLoading() {
  if (!bEls.groups) return;
  bEls.groups.replaceChildren();
  const box = document.createElement("div");
  box.className = "empty-state";
  box.textContent = "Loading the 175-icon catalog…";
  bEls.groups.append(box);
  if (bEls.count) bEls.count.textContent = "Loading…";
}

function renderCatalogError(err) {
  if (bEls.count) bEls.count.textContent = "Catalog unavailable";
  if (!bEls.groups) return;
  bEls.groups.replaceChildren();

  const box = document.createElement("div");
  box.className = "catalog-error";
  box.setAttribute("role", "alert");

  const title = document.createElement("p");
  title.className = "catalog-error-title";
  title.textContent = "The icon catalog could not load.";

  const detail = document.createElement("p");
  detail.className = "catalog-error-detail";
  const reason = err && err.name === "AbortError" ? "request timed out" : (err && err.message) || "network error";
  detail.textContent = `icons.json failed (${reason}). Retry, or open the static index or SVG sprite directly.`;

  const actions = document.createElement("div");
  actions.className = "catalog-error-actions";

  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "btn btn-primary btn-sm";
  retry.id = "catalog-retry";
  retry.textContent = "Retry";
  retry.addEventListener("click", () => {
    void initCatalog({ focusAfter: true });
  });

  const mdLink = document.createElement("a");
  mdLink.className = "btn btn-secondary btn-sm";
  mdLink.href = "./index.md";
  mdLink.textContent = "Open index.md";

  const spriteLink = document.createElement("a");
  spriteLink.className = "btn btn-secondary btn-sm";
  spriteLink.href = "./sprite.svg";
  spriteLink.textContent = "Open sprite.svg";

  actions.append(retry, mdLink, spriteLink);
  box.append(title, detail, actions);
  bEls.groups.append(box);
}

async function initCatalog({ focusAfter = false } = {}) {
  if (catalogLoading) return;
  catalogLoading = true;
  if (focusAfter) renderCatalogLoading();
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ac ? window.setTimeout(() => ac.abort(), CATALOG_TIMEOUT_MS) : 0;
  try {
    const res = await fetch("./icons.json", ac ? { signal: ac.signal } : undefined);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const icons = await res.json();
    if (!Array.isArray(icons) || icons.length === 0) throw new Error("empty catalog");
    browserState.icons = icons;
    iconByName.clear();
    for (const icon of icons) iconByName.set(icon.name, icon);

    selectHeroGlyph(activeHeroIcon, { shouldPlay: false });
    renderBrowser();
    hydrateShowcaseSamples();
    renderFooterGlyph();
    void hydrateDirectionPreview();
    if (focusAfter) bEls.search?.focus({ preventScroll: true });
  } catch (err) {
    renderCatalogError(err);
    if (focusAfter) document.getElementById("catalog-retry")?.focus({ preventScroll: true });
  } finally {
    window.clearTimeout(timer);
    catalogLoading = false;
  }
}

void initCatalog();
