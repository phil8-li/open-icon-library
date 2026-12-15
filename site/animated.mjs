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
let replayTimers = [];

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

function clearReplayTimers() {
  for (const t of replayTimers) window.clearTimeout(t);
  replayTimers = [];
}

function replayList(items, staggerMs = 36) {
  clearReplayTimers();
  items.forEach((icon, index) => {
    const tid = window.setTimeout(() => {
      const slot = slotByName.get(icon.name);
      if (slot) player.playSlot(slot, { restart: true, releaseAfterHold: true });
    }, index * staggerMs);
    replayTimers.push(tid);
  });
}

let inspectorSlots = [];

function replayInspector() {
  for (const slot of inspectorSlots) {
    player.playSlot(slot, { restart: true, releaseAfterHold: true });
  }
}

function updateInspector() {
  const icon = state.selected;
  if (!icon) {
    els.inspector.hidden = true;
    inspectorSlots = [];
    return;
  }
  const story = ICON_STORIES[icon.name];
  els.inspector.hidden = false;
  inspectorSlots = [];

  // Enlarged 32px preview
  els.inspPreview.replaceChildren();
  const bigSlot = document.createElement("span");
  bigSlot.className = "icon-slot";
  bigSlot.style.setProperty("--icon-size", "32px");
  const bigSvg = parseIconSvg(svgMarkupFor(icon, 32), { size: 32 });
  if (bigSvg) bigSlot.append(bigSvg);
  els.inspPreview.append(bigSlot);
  player.bindHost(els.inspPreview, bigSlot, icon.name);
  inspectorSlots.push(bigSlot);

  // True-size 16 / 20 / 24 px previews
  els.inspTrueRow.replaceChildren();
  for (const s of [16, 20, 24]) {
    const wrap = document.createElement("span");
    wrap.className = "icon-slot";
    wrap.style.setProperty("--icon-size", `${s}px`);
    const el = parseIconSvg(svgMarkupFor(icon, s), { size: s });
    if (el) wrap.append(el);
    els.inspTrueRow.append(wrap);
    player.bindHost(wrap, wrap, icon.name);
    inspectorSlots.push(wrap);
  }

  els.inspName.textContent = icon.name;
  const rungLabel = RUNG_META[story.rung].title;
  const modeLabel = story.holds ? "Holds on hover (1.4× leave)" : "Plays once";
  els.inspFacts.textContent = `${rungLabel} · ${modeLabel} · ${story.duration} ms`;
  els.inspStory.textContent = `${story.means} — ${story.says}`;

  // Play immediately in the inspector so the user sees it at 32px and true sizes
  replayInspector();
}

function render() {
  clearReplayTimers();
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
      btn.dataset.selected = state.selected?.name === icon.name ? "true" : "false";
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
      player.bindHost(btn, slot, icon.name);
      slotByName.set(icon.name, slot);

      btn.addEventListener("click", () => {
        player.playSlot(slot, { restart: true, releaseAfterHold: true });
        state.selected = icon;
        els.groupsRoot
          .querySelectorAll('.icon-tile[data-selected="true"]')
          .forEach((el) => (el.dataset.selected = "false"));
        btn.dataset.selected = "true";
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
  window.clearInterval(loopTimer);
  loopTimer = null;
  if (!enabled) return;

  const tick = () => {
    const visible = getFilteredIcons().filter((icon) => {
      const slot = slotByName.get(icon.name);
      if (!slot) return false;
      const r = slot.getBoundingClientRect();
      return r.bottom >= 0 && r.top <= window.innerHeight;
    });
    replayList(visible, 55);
  };
  tick();
  loopTimer = window.setInterval(tick, Math.round(2800 / state.speed));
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

els.inspCloseBtn.addEventListener("click", () => {
  state.selected = null;
  els.groupsRoot
    .querySelectorAll('.icon-tile[data-selected="true"]')
    .forEach((el) => (el.dataset.selected = "false"));
  updateInspector();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.selected) {
    els.inspCloseBtn.click();
  }
});

async function main() {
  const res = await fetch("/icons.json");
  state.icons = await res.json();
  render();
}

main();
