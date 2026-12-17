import { SET_ORDER, initTheme, parseIconSvg } from "./catalog-meta.mjs";
import { IconMotionPlayer } from "./engine/player.mjs";
import { ICON_STORIES } from "./engine/stories.mjs";
import { MOTION_CLASSES, RUNG_META } from "./engine/story-builders.mjs";

const state = {
  icons: [],
  query: "",
  groupBy: "rung",
  groupId: "all",
  size: 24,
  speed: 1,
  looping: false,
  selected: null,
};

const player = new IconMotionPlayer(ICON_STORIES);
const slotByName = new Map();
let loopTimer = null;
let manualReplayTimers = [];
let loopReplayTimers = [];

const els = {
  themeToggle: document.getElementById("theme-toggle"),
  visibleCount: document.getElementById("visible-count"),
  search: document.getElementById("search-input"),
  groupSelect: document.getElementById("group-select"),
  sizeSeg: document.getElementById("size-seg"),
  speedSeg: document.getElementById("speed-seg"),
  loopBtn: document.getElementById("loop-btn"),
  replayAllBtn: document.getElementById("replay-all-btn"),
  groupsRoot: document.getElementById("groups-root"),
  inspector: document.getElementById("inspector"),
  inspPreview: document.getElementById("insp-preview"),
  inspTrueRow: document.getElementById("insp-true-row"),
  inspName: document.getElementById("insp-name"),
  inspFacts: document.getElementById("insp-facts"),
  inspStory: document.getElementById("insp-story"),
  inspWhy: document.getElementById("insp-why"),
  inspScrubber: document.getElementById("insp-scrubber"),
  inspStepBack: document.getElementById("insp-step-back"),
  inspStepFwd: document.getElementById("insp-step-fwd"),
  inspTime: document.getElementById("insp-time"),
  inspReplayBtn: document.getElementById("insp-replay-btn"),
  inspCloseBtn: document.getElementById("insp-close-btn"),
};

initTheme(els.themeToggle);

function svgMarkupFor(icon, size) {
  return icon.compactSvg && size <= 16 ? icon.compactSvg : icon.svg;
}

function getFilteredIcons() {
  const q = state.query.trim().toLowerCase();
  return state.icons.filter((icon) => {
    const story = ICON_STORIES[icon.name];
    if (!story) return false;
    if (state.groupBy === "rung" && state.groupId !== "all" && String(story.rung) !== state.groupId) {
      return false;
    }
    if (state.groupBy === "mode") {
      if (state.groupId === "holds" && !story.holds) return false;
      if (state.groupId === "once" && story.holds) return false;
    }
    if (!q) return true;
    return (
      icon.name.toLowerCase().includes(q) ||
      (icon.aliases || []).some((a) => a.toLowerCase().includes(q)) ||
      story.means.toLowerCase().includes(q) ||
      story.says.toLowerCase().includes(q) ||
      story.motionClass.toLowerCase().includes(q)
    );
  });
}

function groupIcons(list) {
  if (state.groupBy === "mode") {
    const title = state.groupId === "holds" ? "Holds on hover (reverses 1.4× on leave)" : "Plays once (lands on exact rest)";
    return list.length ? [{ id: state.groupId, title, items: list }] : [];
  }
  if (state.groupBy === "rung") {
    return [1, 2, 3]
      .map((r) => ({
        id: `rung-${r}`,
        title: RUNG_META[r].title,
        subtitle: RUNG_META[r].subtitle,
        items: list.filter((icon) => ICON_STORIES[icon.name]?.rung === r),
      }))
      .filter((g) => g.items.length > 0);
  }
  if (state.groupBy === "class") {
    return MOTION_CLASSES.map((c) => ({
      id: c.id,
      title: c.title,
      items: list.filter((icon) => ICON_STORIES[icon.name]?.motionClass === c.id),
    })).filter((g) => g.items.length > 0);
  }
  return SET_ORDER.map((s) => ({
    id: s.id,
    title: s.title,
    items: list.filter((icon) => icon.set === s.id),
  })).filter((g) => g.items.length > 0);
}

function clearManualReplayTimers() {
  for (const t of manualReplayTimers) window.clearTimeout(t);
  manualReplayTimers = [];
}

function clearLoopReplayTimers() {
  for (const t of loopReplayTimers) window.clearTimeout(t);
  loopReplayTimers = [];
}

function replayList(items, staggerMs = 36, { isLoop = false } = {}) {
  if (isLoop) clearLoopReplayTimers();
  else clearManualReplayTimers();
  const bucket = isLoop ? loopReplayTimers : manualReplayTimers;
  items.forEach((icon, index) => {
    const tid = window.setTimeout(() => {
      const slot = slotByName.get(icon.name);
      if (slot) player.playSlot(slot, { restart: true, releaseAfterHold: true });
    }, index * staggerMs);
    bucket.push(tid);
  });
}

let inspectorSlots = [];
let inspectorDisposers = [];
let galleryDisposers = [];

function disposeInspector() {
  for (const d of inspectorDisposers) d();
  inspectorDisposers = [];
  for (const slot of inspectorSlots) player.stopSlot(slot);
  inspectorSlots = [];
}

function syncScrubberUi(ms, duration) {
  const clamped = Math.max(0, Math.min(duration, Math.round(ms)));
  if (els.inspScrubber) {
    els.inspScrubber.max = String(duration);
    els.inspScrubber.value = String(clamped);
  }
  if (els.inspTime) els.inspTime.textContent = `${clamped} / ${duration} ms`;
}

function replayInspector() {
  if (!state.selected) return;
  const story = ICON_STORIES[state.selected.name];
  const runs = inspectorSlots.map((slot) =>
    player.playSlot(slot, { restart: true, releaseAfterHold: true })
  );
  // Subscribe scrubber & timestamp directly to the primary run's authoritative clock (fixes P1.2!)
  const primary = runs[0];
  if (primary) {
    primary.onTime((t, dur) => syncScrubberUi(t, dur));
    primary.onDone(() => syncScrubberUi(0, story.duration));
  }
}

function seekInspector(ms) {
  if (!state.selected) return;
  const story = ICON_STORIES[state.selected.name];
  const clamped = Math.max(0, Math.min(story.duration, Math.round(ms)));
  syncScrubberUi(clamped, story.duration);
  for (const slot of inspectorSlots) {
    player.seekSlot(slot, clamped);
  }
}

function updateInspector() {
  disposeInspector();
  const icon = state.selected;
  if (!icon) {
    els.inspector.hidden = true;
    return;
  }
  const story = ICON_STORIES[icon.name];
  els.inspector.hidden = false;

  // Enlarged 32px preview (properly disposed on re-selection — fixes P2.7 listener leak!)
  els.inspPreview.replaceChildren();
  const bigSlot = document.createElement("span");
  bigSlot.className = "icon-slot";
  bigSlot.style.setProperty("--icon-size", "32px");
  const bigSvg = parseIconSvg(svgMarkupFor(icon, 32), { size: 32 });
  if (bigSvg) bigSlot.append(bigSvg);
  els.inspPreview.append(bigSlot);
  inspectorDisposers.push(player.bindHost(els.inspPreview, bigSlot, icon.name));
  inspectorSlots.push(bigSlot);

  // True-size 16 / 20 / 24 px previews synchronized with the scrubber
  els.inspTrueRow.replaceChildren();
  for (const s of [16, 20, 24]) {
    const wrap = document.createElement("span");
    wrap.className = "icon-slot";
    wrap.style.setProperty("--icon-size", `${s}px`);
    const el = parseIconSvg(svgMarkupFor(icon, s), { size: s });
    if (el) wrap.append(el);
    els.inspTrueRow.append(wrap);
    inspectorDisposers.push(player.bindHost(wrap, wrap, icon.name));
    inspectorSlots.push(wrap);
  }

  els.inspName.textContent = icon.name;
  const rungLabel = RUNG_META[story.rung].title;
  const modeLabel = story.holds ? "Holds on hover (1.4× leave)" : "Plays once";
  els.inspFacts.textContent = `${rungLabel} · ${modeLabel} · ${story.duration} ms`;
  els.inspStory.textContent = `${story.means} — ${story.says}`;
  if (els.inspWhy) els.inspWhy.textContent = (story.whyRung || "").replace(/\s*\(L-\d+[^)]*\)/g, "");
  syncScrubberUi(0, story.duration);

  // Play immediately in the inspector so the user sees it at 32px and true sizes
  replayInspector();
}

function render() {
  clearManualReplayTimers();
  clearLoopReplayTimers();
  for (const d of galleryDisposers) d();
  galleryDisposers = [];
  slotByName.clear();

  const filtered = getFilteredIcons();
  const groups = groupIcons(filtered);

  els.visibleCount.textContent =
    filtered.length === state.icons.length
      ? `${state.icons.length} animated icons`
      : `${filtered.length} of ${state.icons.length} animated icons`;

  els.groupsRoot.replaceChildren();
  els.groupsRoot.style.setProperty("--icon-size", `${state.size}px`);

  if (groups.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No matching animated icons.";
    els.groupsRoot.append(empty);
    return;
  }

  for (const group of groups) {
    const section = document.createElement("section");
    section.className = "sheet-group";
    section.dataset.groupId = group.id;

    const head = document.createElement("div");
    head.className = "group-head";

    const headStart = document.createElement("div");
    headStart.className = "group-head-start";

    const title = document.createElement("h2");
    title.className = "group-title";
    title.textContent = group.title;

    const count = document.createElement("span");
    count.className = "group-count";
    count.textContent = String(group.items.length);

    headStart.append(title, count);
    if (group.subtitle) {
      const sub = document.createElement("span");
      sub.className = "group-subtitle";
      sub.style.cssText = "font-size:12px;opacity:0.72;margin-left:6px;";
      sub.textContent = group.subtitle;
      headStart.append(sub);
    }

    const actions = document.createElement("div");
    actions.className = "group-head-actions";

    const replayBtn = document.createElement("button");
    replayBtn.type = "button";
    replayBtn.className = "group-action-btn";
    replayBtn.textContent = "Replay group";
    replayBtn.addEventListener("click", () => replayList(group.items, 42));
    actions.append(replayBtn);

    head.append(headStart, actions);

    const grid = document.createElement("div");
    grid.className = "icon-grid";

    for (const icon of group.items) {
      const story = ICON_STORIES[icon.name];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "icon-tile";
      btn.dataset.fxHost = "true";
      btn.dataset.icon = icon.name;
      btn.dataset.rung = String(story.rung);
      btn.dataset.holds = String(Boolean(story.holds));
      const isSelected = state.selected?.name === icon.name;
      btn.dataset.selected = isSelected ? "true" : "false";
      btn.setAttribute("aria-pressed", String(isSelected));
      btn.setAttribute("aria-label", `${icon.name}: ${story.means}`);
      btn.title = `${story.means} (${story.duration} ms)`;

      const slot = document.createElement("span");
      slot.className = "icon-slot";
      const svg = parseIconSvg(svgMarkupFor(icon, state.size), { size: state.size });
      if (svg) slot.append(svg);

      const label = document.createElement("span");
      label.className = "icon-name";
      label.textContent = icon.name;

      btn.append(slot, label);
      galleryDisposers.push(player.bindHost(btn, slot, icon.name));
      slotByName.set(icon.name, slot);

      btn.addEventListener("click", () => {
        player.playSlot(slot, { restart: true, releaseAfterHold: true });
        state.selected = icon;
        els.groupsRoot
          .querySelectorAll('.icon-tile[data-selected="true"]')
          .forEach((el) => {
            el.dataset.selected = "false";
            el.setAttribute("aria-pressed", "false");
          });
        btn.dataset.selected = "true";
        btn.setAttribute("aria-pressed", "true");
        updateInspector();
      });

      grid.append(btn);
    }

    section.append(head, grid);
    els.groupsRoot.append(section);
  }
}

function setLooping(enabled) {
  state.looping = enabled;
  els.loopBtn.setAttribute("aria-pressed", String(enabled));
  window.clearTimeout(loopTimer);
  loopTimer = null;
  if (!enabled) {
    clearLoopReplayTimers();
    return;
  }

  const scheduleNext = () => {
    if (!state.looping) return;
    const visible = getFilteredIcons().filter((icon) => {
      const slot = slotByName.get(icon.name);
      if (!slot) return false;
      const r = slot.getBoundingClientRect();
      return r.bottom >= 0 && r.top <= window.innerHeight;
    });
    const stagger = 48;
    replayList(visible, stagger, { isLoop: true });
    // Schedule next cycle strictly AFTER the final visible icon finishes (fixes P2.8 starvation!)
    const batchMs = Math.max(2400, visible.length * stagger + Math.round(950 / state.speed) + 450);
    loopTimer = window.setTimeout(scheduleNext, batchMs);
  };
  scheduleNext();
}

els.search.addEventListener("input", () => {
  state.query = els.search.value;
  render();
});

els.groupSelect.addEventListener("change", () => {
  const [by, id] = els.groupSelect.value.split(":");
  state.groupBy = by;
  state.groupId = id;
  render();
});

els.sizeSeg.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-size]");
  if (!btn) return;
  state.size = Number(btn.dataset.size);
  els.sizeSeg
    .querySelectorAll("button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  render();
});

els.speedSeg.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-speed]");
  if (!btn) return;
  state.speed = Number(btn.dataset.speed);
  player.setPlaybackRate(state.speed);
  els.speedSeg
    .querySelectorAll("button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  if (state.looping) setLooping(true);
});

els.loopBtn.addEventListener("click", () => {
  setLooping(!state.looping);
});

els.replayAllBtn.addEventListener("click", () => {
  replayList(getFilteredIcons(), 30);
});

els.inspPreview.addEventListener("click", replayInspector);
els.inspReplayBtn.addEventListener("click", replayInspector);
els.inspScrubber?.addEventListener("input", () => seekInspector(Number(els.inspScrubber.value)));
els.inspStepBack?.addEventListener("click", () => seekInspector(Number(els.inspScrubber?.value || 0) - 20));
els.inspStepFwd?.addEventListener("click", () => seekInspector(Number(els.inspScrubber?.value || 0) + 20));

els.inspCloseBtn.addEventListener("click", () => {
  const prevName = state.selected?.name;
  state.selected = null;
  els.groupsRoot
    .querySelectorAll('.icon-tile[data-selected="true"]')
    .forEach((el) => {
      el.dataset.selected = "false";
      el.setAttribute("aria-pressed", "false");
    });
  updateInspector();
  if (prevName) {
    els.groupsRoot.querySelector(`.icon-tile[data-icon="${CSS.escape(prevName)}"]`)?.focus?.();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.selected) {
    els.inspCloseBtn.click();
  }
});

async function main() {
  try {
    const res = await fetch("/icons.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.icons = await res.json();
    render();
  } catch (err) {
    els.visibleCount.textContent = "Catalog unavailable";
    els.groupsRoot.textContent = `Could not load icon catalog: ${err.message}`;
  }
}

main();
