// Open Icon Library — H9 + F4 landing page runtime (zero dependencies, zero WebGL shaders).
import {
  CATEGORY_ORDER,
  SET_ORDER,
  categoryOf,
  getSvgMeta,
  initTheme,
  parseIconSvg,
} from "../catalog-meta.mjs";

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

// ---- Theme toggle (pre-paint oil-theme synced across all pages) ----
initTheme(document.querySelectorAll(".js-theme-toggle"));

// ---- Synchronized hero entrance (single fail-open barrier) ----
const fontsReady = (document.fonts && document.fonts.ready)
  ? document.fonts.ready.catch(() => {})
  : Promise.resolve();
const failOpenHero = new Promise((r) => setTimeout(r, 350));
Promise.race([fontsReady, failOpenHero]).then(() => {
  document.documentElement.classList.add("hero-done");
});

// ---- Scroll-to-top links (brand mark & F4 Back to top) ----
const h1El = document.getElementById("hero-heading");
function scrollToTop(e) {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: reducedMq.matches ? "auto" : "smooth" });
  h1El?.focus({ preventScroll: true });
}
document.getElementById("nav-brand-link")?.addEventListener("click", scrollToTop);
document.getElementById("back-to-top")?.addEventListener("click", scrollToTop);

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
  }, 2000);
} else {
  for (const el of revealEls) el.classList.add("is-visible");
}

let scrollRaf = 0;
function onScrollOrResize() {
  if (!scrollRaf) {
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      markVisibleInView();
    });
  }
}
window.addEventListener("scroll", onScrollOrResize, { passive: true });
window.addEventListener("resize", onScrollOrResize, { passive: true });
markVisibleInView();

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

// ---- H9 Hero: live 4x3 specimen drafting grid + quick directory search ----
const specimenGrid = document.getElementById("specimen-grid");
const specimenCode = document.getElementById("specimen-code");
const specimenStatus = document.getElementById("specimen-status");
const allKeylinesBtn = document.getElementById("hero-all-keylines");
let specimenStatusTimer = 0;

function showSpecimenReadout(cell) {
  if (!cell || !specimenCode) return;
  const exportName = cell.dataset.export || cell.dataset.specimen;
  specimenCode.textContent = `<${exportName} /> · 24×24 · 2.0u`;
}

if (specimenGrid) {
  const cells = [...specimenGrid.querySelectorAll(".specimen-cell")];

  for (const cell of cells) {
    cell.addEventListener("pointerenter", () => showSpecimenReadout(cell));
    cell.addEventListener("focus", () => showSpecimenReadout(cell));

    cell.addEventListener("click", async () => {
      const exportName = cell.dataset.export || cell.dataset.specimen;
      const wasPinned = cell.dataset.keyline === "true";

      if (specimenGrid.dataset.allKeylines === "true") {
        cell.dataset.keyline = String(!wasPinned);
        cell.setAttribute("aria-pressed", String(!wasPinned));
      } else {
        for (const other of cells) {
          if (other !== cell) {
            other.dataset.keyline = "false";
            other.setAttribute("aria-pressed", "false");
          }
        }
        const next = !wasPinned;
        cell.dataset.keyline = String(next);
        cell.setAttribute("aria-pressed", String(next));
      }

      showSpecimenReadout(cell);
      const snippet = `import { ${exportName} } from "@phil8-li/open-icon-library/react"`;
      const ok = await copyString(snippet);
      if (specimenStatus) {
        specimenStatus.textContent = ok
          ? `Copied <${exportName} /> React import`
          : `<${exportName} /> keylines ${cell.dataset.keyline === "true" ? "on" : "off"}`;
        specimenStatus.dataset.state = ok ? "copied" : "";
        window.clearTimeout(specimenStatusTimer);
        specimenStatusTimer = window.setTimeout(() => {
          specimenStatus.textContent = "Click any glyph for keylines & React import";
          specimenStatus.dataset.state = "";
        }, 2600);
      }
      if (ok) announce(`Copied <${exportName} /> React import`);
    });
  }

  allKeylinesBtn?.addEventListener("click", () => {
    const next = specimenGrid.dataset.allKeylines !== "true";
    specimenGrid.dataset.allKeylines = String(next);
    allKeylinesBtn.setAttribute("aria-pressed", String(next));
    for (const cell of cells) {
      cell.dataset.keyline = String(next);
      cell.setAttribute("aria-pressed", String(next));
    }
    if (specimenStatus) {
      specimenStatus.dataset.state = "";
      specimenStatus.textContent = next
        ? "All 12 drafting keylines active"
        : "Click any glyph for keylines & React import";
    }
  });
}

// ---- Unified 175-icon browser ----
const bEls = {
  search: document.getElementById("icon-search"),
  heroSearch: document.getElementById("hero-search"),
  heroSearchForm: document.getElementById("hero-search-form"),
  group: document.getElementById("icon-group"),
  sizeSeg: document.getElementById("size-seg"),
  strokeSeg: document.getElementById("stroke-seg"),
  animateToggle: document.getElementById("animate-toggle"),
  count: document.getElementById("icon-count"),
  groups: document.getElementById("icon-groups"),
  browseSection: document.getElementById("browse"),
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
        if (browserState.query.trim() && browserState.icons.length) renderBrowser();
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

// The search data loads on the first use of either search box, and never with the page.
for (const input of [bEls.search, bEls.heroSearch]) {
  input?.addEventListener("focus", () => void loadSemanticSearch());
  input?.addEventListener("input", () => {
    if (input.value.trim()) void loadSemanticSearch();
  });
}

// Sync hero directory search and set jumps into the full 175-icon browser
bEls.heroSearch?.addEventListener("input", () => {
  browserState.query = bEls.heroSearch.value;
  if (bEls.search) bEls.search.value = browserState.query;
  if (browserState.icons.length) renderBrowser();
});

bEls.heroSearchForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  browserState.query = bEls.heroSearch?.value || "";
  if (bEls.search) bEls.search.value = browserState.query;
  if (browserState.icons.length) renderBrowser();
  bEls.browseSection?.scrollIntoView({ behavior: reducedMq.matches ? "auto" : "smooth", block: "start" });
  bEls.search?.focus({ preventScroll: true });
});

for (const jumpBtn of document.querySelectorAll("[data-jump-set]")) {
  jumpBtn.addEventListener("click", () => {
    const setId = jumpBtn.dataset.jumpSet;
    if (!setId) return;
    browserState.groupBy = "set";
    browserState.groupId = setId;
    browserState.query = "";
    if (bEls.search) bEls.search.value = "";
    if (bEls.heroSearch) bEls.heroSearch.value = "";
    if (bEls.group) bEls.group.value = `set:${setId}`;
    if (browserState.icons.length) renderBrowser();
    bEls.browseSection?.scrollIntoView({ behavior: reducedMq.matches ? "auto" : "smooth", block: "start" });
  });
}

bEls.search?.addEventListener("input", () => {
  browserState.query = bEls.search.value;
  if (bEls.heroSearch) bEls.heroSearch.value = browserState.query;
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

    renderBrowser();
    hydrateShowcaseSamples();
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

// Deferred cookieless marketing tracking (loaded after window load).
const loadTrack = () => {
  const mod = "./" + "track.js";
  import(mod).then((m) => m.initTracking?.()).catch(() => {});
};
if (document.readyState === "complete") loadTrack();
else window.addEventListener("load", loadTrack, { once: true });
