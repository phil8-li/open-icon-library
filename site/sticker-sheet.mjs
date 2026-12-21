import {
  CATEGORY_ORDER,
  SET_ORDER,
  categoryOf,
  initTheme,
  parseIconSvg,
} from "./catalog-meta.mjs";

const state = {
  icons: [],
  query: "",
  groupBy: "set",
  groupId: "all",
  size: 24,
  strokeWidth: 2,
  selected: null,
};

const els = {
  themeToggle: document.getElementById("theme-toggle"),
  visibleCount: document.getElementById("visible-count"),
  search: document.getElementById("search-input"),
  groupSelect: document.getElementById("group-select"),
  sizeSeg: document.getElementById("size-seg"),
  strokeSeg: document.getElementById("stroke-seg"),
  groupsRoot: document.getElementById("groups-root"),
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

initTheme(els.themeToggle);

function svgMarkupFor(icon, size) {
  return icon.compactSvg && size <= 16 ? icon.compactSvg : icon.svg;
}

function getFilteredIcons() {
  const q = state.query.trim().toLowerCase();
  return state.icons.filter((icon) => {
    if (state.groupId !== "all") {
      if (state.groupBy === "set" && icon.set !== state.groupId) return false;
      if (state.groupBy === "category" && categoryOf(icon) !== state.groupId) return false;
    }
    if (!q) return true;
    if (icon.name.toLowerCase().includes(q)) return true;
    if (icon.set.toLowerCase().includes(q)) return true;
    return (icon.aliases || []).some((a) => a.toLowerCase().includes(q));
  });
}

function groupIcons(list) {
  if (state.groupBy === "alpha") {
    return list.length ? [{ id: "all", title: "All icons (A–Z)", items: list }] : [];
  }
  const order = state.groupBy === "set" ? SET_ORDER : CATEGORY_ORDER;
  return order
    .map((g) => ({
      ...g,
      items: list.filter((icon) =>
        state.groupBy === "set" ? icon.set === g.id : categoryOf(icon) === g.id
      ),
    }))
    .filter((g) => g.items.length > 0);
}

function flashButton(btn, label) {
  const prev = btn.dataset.origLabel || btn.textContent;
  btn.dataset.origLabel = prev;
  btn.textContent = label;
  window.clearTimeout(btn._t);
  btn._t = window.setTimeout(() => {
    btn.textContent = prev;
  }, 1100);
}

async function copyText(text, btn, feedback = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    if (btn) flashButton(btn, feedback);
  } catch {
    if (btn) flashButton(btn, "Copy failed");
  }
}

function updateInspector() {
  const icon = state.selected;
  if (!icon) {
    els.inspector.hidden = true;
    return;
  }
  els.inspector.hidden = false;

  els.inspPreview.replaceChildren();
  const big = parseIconSvg(svgMarkupFor(icon, 32), {
    size: 32,
    strokeWidth: state.strokeWidth,
  });
  if (big) els.inspPreview.append(big);

  els.inspTrueRow.replaceChildren();
  for (const s of [16, 20, 24]) {
    const el = parseIconSvg(svgMarkupFor(icon, s), {
      size: s,
      strokeWidth: state.strokeWidth,
    });
    if (el) els.inspTrueRow.append(el);
  }

  els.inspName.textContent = icon.name;
  const facts = [
    `set: ${icon.set}`,
    `source: ${icon.source}`,
    icon.compactSvg ? "has 16 px compact master" : null,
  ].filter(Boolean);
  els.inspFacts.textContent = facts.join(" · ");

  if (icon.aliases && icon.aliases.length > 0) {
    els.inspAlias.textContent = `React: ${icon.aliases.join(", ")} · Sprite: #icon-${icon.name}`;
    els.copyReactBtn.hidden = false;
  } else {
    els.inspAlias.textContent = `Sprite: #icon-${icon.name} · SVG: svg/${icon.name}.svg`;
    els.copyReactBtn.hidden = true;
  }
}

function render() {
  const filtered = getFilteredIcons();
  const groups = groupIcons(filtered);

  els.visibleCount.textContent =
    filtered.length === state.icons.length
      ? `${state.icons.length} icons`
      : `${filtered.length} of ${state.icons.length} icons`;

  els.groupsRoot.replaceChildren();
  els.groupsRoot.style.setProperty("--icon-size", `${state.size}px`);

  if (groups.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No matching icons.";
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
    head.append(headStart);

    const grid = document.createElement("div");
    grid.className = "icon-grid";

    for (const icon of group.items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "icon-tile";
      btn.dataset.icon = icon.name;
      const isSelected = state.selected?.name === icon.name;
      btn.dataset.selected = isSelected ? "true" : "false";
      btn.setAttribute("aria-pressed", String(isSelected));
      btn.title = icon.aliases?.length
        ? `${icon.name} (${icon.aliases.join(", ")})`
        : icon.name;

      const slot = document.createElement("span");
      slot.className = "icon-slot";
      const svg = parseIconSvg(svgMarkupFor(icon, state.size), {
        size: state.size,
        strokeWidth: state.strokeWidth,
      });
      if (svg) slot.append(svg);

      const label = document.createElement("span");
      label.className = "icon-name";
      label.textContent = icon.name;

      btn.append(slot, label);
      btn.addEventListener("click", () => {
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

els.strokeSeg.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-stroke]");
  if (!btn) return;
  state.strokeWidth = Number(btn.dataset.stroke);
  els.strokeSeg
    .querySelectorAll("button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  render();
  updateInspector();
});

els.copyNameBtn.addEventListener("click", () => {
  if (state.selected) void copyText(state.selected.name, els.copyNameBtn);
});

els.copyReactBtn.addEventListener("click", () => {
  const alias = state.selected?.aliases?.[0];
  if (alias) {
    void copyText(
      `import { ${alias} } from "@phil8-li/open-icon-library/react"`,
      els.copyReactBtn
    );
  }
});

els.copySvgBtn.addEventListener("click", () => {
  if (state.selected) {
    void copyText(svgMarkupFor(state.selected, state.size), els.copySvgBtn);
  }
});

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
    const res = await fetch("../icons.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.icons = await res.json();
    render();
  } catch (err) {
    els.visibleCount.textContent = "Catalog unavailable";
    els.groupsRoot.textContent = `Could not load icon catalog: ${err.message}`;
  }
}

main();
