import { initFamily, copyText } from "./family-motion.js";
import { parseIconSvg } from "../catalog-meta.mjs";

initFamily();

const $ = selector => document.querySelector(selector);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const hero = $("#hero-stage");
const wall = $("#footer-stage");
const phone = matchMedia("(max-width: 719px)");
const shortPhone = matchMedia("(max-width: 719px) and (max-height: 739px)");
const grid = $(".demo-thumbs");
const search = $("#icon-search");
const narrow = matchMedia("(max-width: 499px)");
const prompt = search.placeholder;
const fitPrompt = () => { search.placeholder = narrow.matches ? "Search icons" : prompt; };
narrow.addEventListener("change", fitPrompt);
fitPrompt();
const viewer = $("#viewer");
const scrub = $("#demo-scrub");
const play = $("#demo-play");
const stage = $("#stage");
const slots = [$("#viewer-slot"), $("#size-24"), $("#size-16")];
const buttons = new Map([...grid.children].map(button => [button.dataset.value, button]));
const cells = new Map();
const icons = new Map();
const bindings = new WeakMap();
let pinned = "compass", shown, size = 24;
let enginePromise, player, stories;
let currentRun, resumeAfterSeek, restoreTimer;
let wave, ignoreHover = false;

function loadEngine() {
  if (!enginePromise) {
    enginePromise = Promise.all([import("../engine/player.mjs"), import("../engine/stories.mjs")])
      .then(([{ IconMotionPlayer }, { ICON_STORIES }]) => {
        stories = ICON_STORIES;
        player = new IconMotionPlayer(stories, { offscreenPolicy: "stop", hiddenPolicy: "stop" });
        $("#toast").textContent = "";
        scrub.disabled = reduce.matches;
        prepareViewer();
        return player;
      })
      .catch(error => {
        enginePromise = null;
        throw error;
      });
  }
  return enginePromise;
}

function svgMarkupFor(icon, size) {
  return icon.compactSvg && size <= 16 ? icon.compactSvg : icon.svg;
}

function motionError() {
  $("#toast").textContent = "Motion did not load. Press Play to try again.";
}

// Replace only the drawing. The host, its accessible name and its dimensions stay put.
function hydrateSlot(slot, icon, px, host = slot) {
  const prior = bindings.get(slot);
  if (prior?.icon !== icon || prior?.px !== px) {
    prior?.dispose?.();
    slot.replaceChildren(parseIconSvg(svgMarkupFor(icon, px), { size: px }));
    bindings.set(slot, { icon, px });
  }
  const binding = bindings.get(slot);
  if (player && !binding.dispose) binding.dispose = player.bindHost(host, slot, icon.name);
}

function slotFor(cell) {
  const slot = cell.querySelector(".tile-slot, .hero-slot") || cell;
  hydrateSlot(slot, icons.get(cell.dataset.value), cell.parentElement === grid ? size : 24, cell);
  return slot;
}

function slide(from, to) {
  if (!from || !to || from === to || reduce.matches) return;
  to.style.setProperty("--dx", `${from.offsetLeft - to.offsetLeft}px`);
  to.style.setProperty("--dy", `${from.offsetTop - to.offsetTop}px`);
  to.style.setProperty("--sx", from.offsetWidth / to.offsetWidth || 1);
}

function highlight(container, cell, travel) {
  const previous = container.querySelector("[data-current]");
  if (previous === cell) return;
  if (travel) slide(previous, cell);
  else if (container === grid) cell?.removeAttribute("style");
  previous?.removeAttribute("data-current");
  if (cell) cell.dataset.current = "true";
}

function pin(name) {
  buttons.get(pinned).setAttribute("aria-pressed", "false");
  buttons.get(name).setAttribute("aria-pressed", "true");
  pinned = name;
  highlight(wall, cells.get(name));
  if (phone.matches) layoutWall();
  $("#footer-icon-name").textContent = name;
  $("#footer-run").dataset.copy = icons.get(name).svg;
  $("#footer-run").disabled = false;
}

function refreshCopies() {
  const icon = icons.get(shown);
  $("#demo-copy").dataset.copy = svgMarkupFor(icon, size);
  $("#demo-react").dataset.copy = `import { ${icon.aliases[0]} } from "@phil8-li/open-icon-library/react"`;
}

function time(ms, duration, state) {
  scrub.max = duration;
  scrub.value = Math.round(ms);
  $("#time").textContent = `${scrub.value} ms`;
  play.textContent = state === "running" || state === "reversing" ? "Pause" : "Play";
}

function prepareViewer() {
  const icon = icons.get(shown);
  slots.forEach((slot, i) => hydrateSlot(slot, icon, [size, 24, 16][i]));
  const story = stories?.[shown];
  describe(story);
  time(0, story?.duration || 1000);
}

function describe(story) {
  $("#specimen-status").textContent = reduce.matches ? "Reduced motion is on." : (story?.says || "").replace(/\s*\([^)]*\)/g, "").trim();
  const why = $("#specimen-why");
  const reason = story?.whyRung?.replace(/\s*\(L-\d+(?:,\s*L-\d+)*\)|\s*\bL-\d+\b/g, "").trim();
  why.hidden = reduce.matches || !reason;
  why.textContent = why.hidden ? "" : `Why: ${reason}`;
}

// Use one story clock, including reverse travel, pause and keyboard scrubbing.
function follow(run) {
  if (!run || currentRun === run) return;
  currentRun = run;
  const proofs = slots.slice(1).filter(slot => slot.offsetWidth);
  const sync = (ms, duration, state) => {
    for (const proof of proofs) player.seekSlot(proof, ms);
    time(ms, duration, state);
  };
  run.onTime(sync);
  sync(run.currentTime, run.duration, run.state);
  run.onDone(() => {
    for (const proof of proofs) player.stopSlot(proof);
    currentRun = null;
    time(0, run.duration);
  });
}

async function playViewer(name = shown, restart = true) {
  if (reduce.matches) return;
  try {
    await loadEngine();
    if (shown === name && !reduce.matches) follow(player.playSlot(slots[0], { restart, releaseAfterHold: true }));
  } catch { motionError(); }
}

function select(name, { travel = false, animate = true } = {}) {
  clearTimeout(restoreTimer);
  highlight(grid, buttons.get(name), travel);
  if (name !== shown) {
    const previous = slots[0].firstElementChild;
    buttons.get(shown)?.removeAttribute("data-current");
    shown = name;
    prepareViewer();
    refreshCopies();
    $("#viewer-name").textContent = name;
    $("#separate").hidden = !icons.get(name).compactSvg;
    if (animate && !reduce.matches) {
      const old = document.createElement("span");
      old.className = "departing";
      old.append(previous);
      stage.append(old);
      const frames = [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }];
      old.animate(frames, { duration: 120, direction: "reverse" }).onfinish = () => old.remove();
      slots[0].animate(frames, 120);
    }
  }
  if (animate) playViewer(name, false);
}

function transport() {
  if (currentRun?.state === "running" || currentRun?.state === "reversing") currentRun.pause();
  else if (currentRun?.state === "paused" || currentRun?.state === "seeking") currentRun.resume();
  else playViewer();
}

play.addEventListener("click", transport);
stage.addEventListener("click", () => playViewer());
let stageTimer;
stage.addEventListener("pointerenter", event => {
  if (event.pointerType !== "touch" && !reduce.matches) stageTimer = setTimeout(() => playViewer(), 50);
});
stage.addEventListener("pointerleave", () => {
  clearTimeout(stageTimer);
  currentRun?.release();
});
scrub.addEventListener("input", () => {
  if (currentRun?.state !== "seeking") resumeAfterSeek = ["running", "reversing"].includes(currentRun?.state);
  follow(player.seekSlot(slots[0], Number(scrub.value)));
});
scrub.addEventListener("change", () => {
  if (resumeAfterSeek) currentRun?.resume();
  resumeAfterSeek = false;
});

function closeDock() {
  viewer.classList.remove("open");
  grid.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
}
$("#dock-close").addEventListener("click", closeDock);

// The engine owns 50 ms hover intent, re-entry and smooth release once bound.
function listen(cell) {
  let timer;
  const enter = event => {
    if (event.pointerType === "touch") return;
    const inGrid = cell.parentElement === grid;
    if (inGrid && ignoreHover) {
      // Suppress the bound player's enter as well, without blocking clicks.
      event.stopImmediatePropagation();
      cell.addEventListener("pointermove", enter, { once: true });
      return;
    }
    if (cell.parentElement === hero) highlight(hero, cell, true);
    if (inGrid) clearTimeout(restoreTimer);
    timer = setTimeout(async () => {
      if (inGrid) select(cell.dataset.value);
      const bound = bindings.get(cell.querySelector(".tile-slot, .hero-slot") || cell)?.dispose;
      if (reduce.matches || (bound && event.type === "pointerenter")) return;
      try {
        await loadEngine();
        if (cell.matches(":hover") && !reduce.matches) player.playSlot(slotFor(cell), { restart: false });
      } catch { motionError(); }
    }, 50);
  };
  cell.addEventListener("pointerenter", enter);
  cell.addEventListener("pointerleave", () => {
    clearTimeout(timer);
    cell.removeEventListener("pointermove", enter);
  });
}

grid.addEventListener("pointerleave", () => {
  restoreTimer = setTimeout(() => {
    if (shown !== pinned) {
      const active = buttons.get(pinned);
      const fallback = grid.querySelector('[tabindex="0"]');
      select(grid.contains(active) ? pinned : fallback?.dataset.value || pinned, { animate: false });
    }
  }, 200);
});

function stopWave() {
  if (!wave) return;
  const { button, timers, runs } = wave;
  wave = null;
  for (const timer of timers) clearTimeout(timer);
  for (const run of runs) run.cancel();
  if (button) button.firstElementChild.textContent = "Play all";
}

async function playWave(container, button) {
  const stopping = button && wave?.button === button;
  stopWave();
  if (stopping || reduce.matches) return;
  const session = wave = { button, timers: [], runs: new Set() };
  if (button) button.firstElementChild.textContent = "Stop";
  try { await loadEngine(); } catch {
    if (session === wave) stopWave();
    if (button) motionError();
    return;
  }
  if (session !== wave || reduce.matches) return;
  const isHero = container === hero;
  const top = isHero ? 0 : $(".tools").getBoundingClientRect().bottom;
  const bottom = isHero ? $("[data-paper]").getBoundingClientRect().top : innerHeight;
  const cells = [...container.querySelectorAll("[data-value]")].filter(cell => {
    const rect = cell.getBoundingClientRect();
    return rect.width && rect.bottom > top && rect.top < bottom;
  });
  let pending = cells.length;
  if (!pending) return stopWave();
  const finish = () => { if (!--pending && session === wave) stopWave(); };
  for (const cell of cells) {
    const row = Math.round((cell.offsetTop - cells[0].offsetTop) / cell.offsetHeight);
    const col = Math.round(cell.offsetLeft / cell.offsetWidth);
    session.timers.push(setTimeout(() => {
      const run = player.playSlot(slotFor(cell), { releaseAfterHold: true });
      if (!run) return finish();
      session.runs.add(run);
      run.onDone(finish);
    }, (row + col) * (isHero ? 45 : 26)));
  }
}

function motionPreference() {
  stopWave();
  for (const button of document.querySelectorAll(".wave")) {
    button.disabled = reduce.matches;
    button.firstElementChild.textContent = reduce.matches ? "Reduced motion is on" : "Play all";
  }
  play.disabled = stage.disabled = reduce.matches;
  scrub.disabled = reduce.matches || !player;
  describe(stories?.[shown]);
}

function scheduleIdleHeroWave() {
  const run = () => {
    if (reduce.matches || wave || document.visibilityState !== "visible" || navigator.connection?.saveData ||
        document.documentElement.dataset.capture === "og" || $("[data-paper]").getBoundingClientRect().top < innerHeight / 2) return;
    playWave(hero).catch(() => {});
  };
  if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 1200 });
  else setTimeout(run, 600);
}

function enableSearch(all, rank, semantics) {
  const names = all.map(icon => icon.name);
  let visible = [...buttons.values()];
  let category = "all";
  // A jump can move a different tile under a stationary pointer. Wait for
  // actual pointer movement before resuming hover; touch must stay tappable.
  function jumpToSheet() {
    if (!ignoreHover) {
      ignoreHover = true;
      addEventListener("pointermove", () => { ignoreHover = false; }, { once: true, capture: true });
    }
    $("#demo").scrollIntoView();
  }
  const focusable = target => {
    for (const button of visible) button.tabIndex = button === target ? 0 : -1;
  };
  function filter() {
    stopWave();
    const query = search.value.trim().toLowerCase();
    const ids = new Set(query ? rank(query, { limit: names.length }).map(match => match.id) : names);
    for (const icon of all) {
      if ([icon.name, ...icon.aliases].some(word => word.toLowerCase().includes(query))) ids.add(icon.name);
    }
    visible = [...ids].filter(id => category === "all" || (category === "compact"
      ? icons.get(id).compactSvg : semantics.icons[id].category === category)).map(id => buttons.get(id));
    grid.replaceChildren(...visible);
    const selected = buttons.get(pinned);
    focusable(visible.includes(selected) ? selected : visible[0]);
    $("#icon-count").textContent = `${visible.length} icon${visible.length === 1 ? "" : "s"}`;
    $("#no-results").hidden = !!visible.length;
    $("#no-results span").textContent = `No icon for “${search.value.trim() || category}”.`;
    if (visible.length) select(visible.includes(selected) ? pinned : visible[0].dataset.value, { animate: false });
    $("#demo").scrollIntoView();
  }
  function reset() {
    category = "all";
    for (const item of $("#demo-filter").children) item.setAttribute("aria-pressed", String(item.dataset.value === category));
    search.value = "";
    filter();
  }
  $("#no-results button").addEventListener("click", () => { reset(); search.focus(); });
  search.addEventListener("input", filter);
  search.addEventListener("keydown", event => {
    if (event.key === "Enter") visible[0]?.click();
    if (event.key === "Escape" && search.value) {
      event.preventDefault();
      search.value = "";
      filter();
    } else if (event.key === "ArrowDown" || event.key === "Escape") {
      event.preventDefault();
      grid.querySelector('[tabindex="0"]')?.focus();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "/" || event.target === search || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    jumpToSheet();
    search.focus({ preventScroll: true });
  });
  $("#demo-filter").addEventListener("tabs:change", event => {
    category = event.detail.value;
    filter();
  });
  $("#demo-size").addEventListener("tabs:change", event => {
    const next = Number(event.detail.value);
    if (size === next) return;
    stopWave();
    size = next;
    grid.dataset.size = size;
    if (icons.get(shown).compactSvg) prepareViewer();
    for (const button of buttons.values()) {
      const slot = button.querySelector(".tile-slot");
      if (bindings.has(slot) || button.hasAttribute("data-compact")) slotFor(button);
      if (!reduce.matches && button.isConnected) slot.animate([{ transform: `scale(${size === 16 ? 2 : .5})` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(.16,1,.3,1)" });
    }
    refreshCopies();
  });
  grid.addEventListener("keydown", event => {
    if (event.key === " ") {
      event.preventDefault();
      playViewer();
      if (!reduce.matches && player) player.playSlot(slotFor(event.target), { releaseAfterHold: true });
      return;
    }
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const index = visible.indexOf(event.target);
    const next = { ArrowUp: index - columns, ArrowDown: index + columns, ArrowLeft: index - 1,
      ArrowRight: index + 1, Home: 0, End: visible.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = visible[Math.min(visible.length - 1, Math.max(0, next))];
    if (!target) return;
    if (event.key === "Home") jumpToSheet();
    focusable(target);
    target.focus();
  });
  grid.addEventListener("focusin", event => {
    if (event.target.matches(":focus-visible")) select(event.target.dataset.value, { travel: true });
  });
  grid.addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button) return;
    const name = button.dataset.value;
    if (event.shiftKey) {
      const label = button.querySelector(".name");
      const copied = await copyText(svgMarkupFor(icons.get(name), size));
      label.textContent = copied ? "Copied" : "Copy failed";
      if (!reduce.matches) label.animate([{ opacity: 0 }, { opacity: 1 }], 180);
      setTimeout(() => { label.textContent = name; }, 1200);
      return;
    }
    pin(name);
    focusable(button);
    viewer.classList.add("open");
    select(name);
    if (!reduce.matches && player) player.playSlot(slotFor(button), { restart: false, releaseAfterHold: true });
  });
  hero.addEventListener("click", event => {
    const cell = event.target.closest(".hero-cell");
    if (!cell) return;
    if (category !== "all" || search.value) reset();
    const button = buttons.get(cell.dataset.value);
    jumpToSheet();
    button.click();
    button.focus({ preventScroll: true });
  });
  focusable(buttons.get(pinned));
  search.disabled = false;
}

function buildWall(all) {
  for (const { name } of all) {
    const cell = document.createElement("span");
    cell.className = "wall-cell";
    cell.dataset.value = name;
    cell.append(buttons.get(name).querySelector("svg").cloneNode(true));
    listen(cell);
    cell.addEventListener("click", () => { pin(name); select(name, { animate: false }); });
    cells.set(name, cell);
  }
  phone.addEventListener("change", layoutWall);
  shortPhone.addEventListener("change", layoutWall);
  if (!phone.matches) layoutWall();
}

function layoutWall() {
  const rows = phone.matches ? (shortPhone.matches ? 3 : 5) : Math.ceil(cells.size / 26);
  const cols = phone.matches ? 7 : Math.ceil(cells.size / rows);
  wall.style.setProperty("--wall-cols", cols);
  wall.style.setProperty("--wall-rows", rows);
  const list = [...cells.values()];
  const center = Math.floor(rows * cols / 2);
  if (phone.matches) {
    const selected = cells.get(pinned);
    list.splice(list.indexOf(selected), 1);
    list.splice(rows * cols - 1);
    list.splice(center, 0, selected);
  }
  const gap = phone.matches ? 0 : rows * cols - cells.size;
  list.forEach((cell, i) => {
    const offset = i >= (rows - 1) * cols ? gap / 2 : 0;
    cell.style.translate = offset ? `${offset * 100}%` : "";
    cell.style.setProperty("--column", i % cols + offset);
  });
  wall.replaceChildren(...list);
}

function labels() {
  // Reserve the resting width even while a shorter confirmation is shown.
  for (const button of document.querySelectorAll("[data-copy], .wave")) {
    button.dataset.rest = button.textContent;
    const label = document.createElement("span");
    label.textContent = button.textContent;
    label.dataset.copyLabel = "";
    button.replaceChildren(label);
    const observer = new MutationObserver(() => {
      if (reduce.matches) return;
      const isWave = button.matches(".wave");
      label.animate([{ opacity: 0, translate: "0 40%" }, { opacity: 1, translate: "0 0" }], {
        duration: isWave ? 160 : 180, delay: isWave || label.textContent === button.dataset.rest ? 0 : 90, fill: "backwards",
      });
    });
    observer.observe(button, { childList: true, subtree: true });
  }
}

async function readData(file) {
  const response = await fetch(new URL(file, import.meta.url));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const optics = $("#optics-why");
// The chapter touches the viewport edge on load. Wait for the first scroll.
const proofObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  proofObserver.disconnect();
  Promise.all([import("./optics-chapter.js"), readData("optical-data.json")])
    .then(([module, data]) => module.init(optics, data, reduce))
    .catch(() => { $("#ink").textContent = "Comparison unavailable. Showing the final drawings."; });
}, { rootMargin: "0px 0px -1px" });
proofObserver.observe(optics);

async function initCatalog() {
  const [all, semantics, { createIconSearch }] = await Promise.all([
    readData("../../icons.json"), readData("../../semantics.json"), import("../../search.mjs"),
  ]);
  for (const icon of all) {
    icons.set(icon.name, icon);
    const button = buttons.get(icon.name);
    const slot = document.createElement("span");
    slot.className = "tile-slot";
    slot.append(button.firstElementChild);
    const label = document.createElement("span");
    label.className = "name";
    label.textContent = icon.name;
    button.append(slot, label);
    button.disabled = false;
    button.toggleAttribute("data-compact", !!icon.compactSvg);
    listen(button);
  }
  for (const cell of hero.querySelectorAll(".hero-cell")) {
    cell.disabled = false;
    listen(cell);
    cell.addEventListener("focus", () => highlight(hero, cell, true));
  }
  const chapter = $("#motion-why");
  const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearby.disconnect();
    Promise.all([import("./motion-chapter.js"), loadEngine()])
      .then(([module, engine]) => module.init(chapter, icons, engine, stories, reduce))
      .catch(motionError);
  }, { rootMargin: "300px" });
  nearby.observe(chapter);
  buildWall(all);
  pin(pinned);
  select(pinned, { animate: false });
  enableSearch(all, createIconSearch(semantics), semantics);
  for (const row of document.querySelectorAll("[data-tabs]")) {
    for (const option of row.children) option.dataset.label = option.textContent;
    row.addEventListener("click", event => {
      if (event.target.matches("button")) slide(row.querySelector('[aria-pressed="true"]'), event.target);
    }, true);
  }
  for (const button of document.querySelectorAll("[data-copy]")) {
    button.addEventListener("click", () => {
      if (!reduce.matches) button.firstElementChild.animate([{ opacity: 1 }, { opacity: 0, translate: "0 -40%" }], 90);
    });
  }
  $("#demo-copy").disabled = $("#demo-react").disabled = false;
  $("#hero-run").addEventListener("click", event => playWave(hero, event.currentTarget));
  $("#demo-wave").addEventListener("click", event => playWave(grid, event.currentTarget));
  motionPreference();
  reduce.addEventListener("change", motionPreference);
  if (document.readyState === "complete") scheduleIdleHeroWave();
  else window.addEventListener("load", scheduleIdleHeroWave, { once: true });
}

const subjects = $("#subjects");
subjects.addEventListener("tabs:change", ({ detail }) => {
  for (const figure of document.querySelectorAll("[data-subject]")) {
    figure.hidden = figure.dataset.subject !== detail.value;
  }
});
for (const button of subjects.children) button.disabled = false;

labels();
$("#copy-clone").disabled = false;
initCatalog().catch(() => {
  grid.inert = true;
  $("#toast").textContent = "The demo did not load. Reload the page to try again.";
});

const loadTrack = () => import("./track.js").then(m => m.initTracking()).catch(() => {});
if (document.readyState === "complete") loadTrack();
else window.addEventListener("load", loadTrack, { once: true });
