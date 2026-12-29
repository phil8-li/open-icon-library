import { initFamily, announce } from "./family-motion.js";
import { parseIconSvg } from "../catalog-meta.mjs";

initFamily();

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const heroStage = document.querySelector("#hero-stage");
const heroRun = document.querySelector("#hero-run");
const specimenStatus = document.querySelector("#specimen-status");
const copyClone = document.querySelector("#copy-clone");
const search = document.querySelector("#icon-search");
const grid = document.querySelector(".demo-thumbs");
const buttons = new Map([...grid.children].map(button => [button.dataset.value, button]));
const preview = document.querySelector("#preview");
const play = document.querySelector("#play");
const message = document.querySelector("#toast");
const footerIcon = document.querySelector("#footer-icon use");
const footerIconName = document.querySelector("#footer-icon-name");
let selected = "compass";
let disposeStory;
let enginePromise;

if (copyClone) copyClone.disabled = false;

if (heroRun && heroStage) {
  heroRun.disabled = false;
  heroRun.addEventListener("click", () => {
    const on = heroStage.dataset.grid !== "on";
    heroStage.dataset.grid = on ? "on" : "off";
    heroRun.setAttribute("aria-pressed", String(on));
    heroRun.textContent = on ? "Hide the grid" : "Show the grid";
    if (specimenStatus) specimenStatus.textContent = on ? "24-unit grid shown" : "Actual size";
    announce(on ? "24-unit grid shown behind compass" : "24-unit grid hidden");
  });
}

function loadEngine() {
  if (!enginePromise) {
    enginePromise = Promise.all([import("../engine/player.mjs"), import("../engine/stories.mjs")])
      .then(([{ IconMotionPlayer }, { ICON_STORIES }]) => new IconMotionPlayer(ICON_STORIES))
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

play.addEventListener("click", async () => {
  if (reduce.matches) {
    message.textContent = "Motion is off in your device settings.";
    return;
  }
  const name = selected;
  try {
    const player = await loadEngine();
    if (selected !== name || reduce.matches) return;
    message.textContent = "";
    disposeStory?.();
    disposeStory = player.bindHost(preview, preview, name);
    player.playSlot(preview, { releaseAfterHold: true });
  } catch {
    message.textContent = "Motion did not load. Try again.";
  }
});

function setCopy(selector, text, label) {
  const button = document.querySelector(selector);
  if (!button) return;
  button.dataset.copy = text;
  button.disabled = false;
  if (!label) return;
  // A pending copy confirmation belongs to the previous drawing, not this one.
  const slot = document.createElement("span");
  slot.dataset.copyLabel = "";
  slot.textContent = label;
  button.replaceChildren(slot);
}

function select(icon) {
  if (!icon) return;
  const { name, aliases, compactSvg } = icon;
  const label = name.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");
  const react = `import { ${aliases[0]} } from "@phil8-li/open-icon-library/react"`;
  disposeStory?.();
  disposeStory = null;
  message.textContent = "";
  buttons.get(selected)?.setAttribute("aria-pressed", "false");
  buttons.get(name)?.setAttribute("aria-pressed", "true");
  selected = name;
  preview.replaceChildren(parseIconSvg(icon.svg, { size: 124 }));
  document.querySelector(".sizes use").setAttribute("href", `./sprite.svg#icon-${name}`);
  const small = document.querySelector(".sizes span:last-child");
  small.hidden = !compactSvg;
  if (compactSvg) small.replaceChildren(parseIconSvg(svgMarkupFor(icon, 16), { size: 16 }), "16 px");
  document.querySelector("#demo-status").textContent = label;
  setCopy("#demo-copy", icon.svg);
  setCopy("#copy-react", react);
  setCopy("#footer-run", icon.svg, `Copy ${label} SVG`);
  if (footerIcon) footerIcon.setAttribute("href", `./sprite.svg#icon-${name}`);
  if (footerIconName) footerIconName.textContent = name;
}

function enableSearch(icons, rank, byName) {
  const names = icons.map(icon => icon.name);
  let visible = [...buttons.values()];
  const focusable = target => {
    for (const button of visible) button.tabIndex = button === target ? 0 : -1;
  };
  // One tab stop for the entire set. Arrow keys follow the responsive grid.
  grid.addEventListener("keydown", event => {
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const index = visible.indexOf(event.target);
    const next = {
      ArrowUp: index - columns,
      ArrowDown: index + columns,
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: visible.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = visible[Math.min(visible.length - 1, Math.max(0, next))];
    if (!target) return;
    focusable(target);
    target.focus();
  });
  grid.addEventListener("click", event => {
    const button = event.target.closest("button[data-value]");
    if (!button || button.disabled) return;
    const icon = byName.get(button.dataset.value);
    if (!icon) return;
    select(icon);
    focusable(button);
  });
  search.addEventListener("keydown", event => {
    if (event.key === "Enter") visible[0]?.click();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      grid.querySelector('[tabindex="0"]')?.focus();
    }
  });
  search.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();
    const matches = query ? rank(query, { limit: 50 }).map(match => match.id) : names;
    const ids = new Set(matches);
    // Keep literal substrings and React aliases even for partial words.
    for (const icon of icons) {
      if ([icon.name, ...icon.aliases].some(word => word.toLowerCase().includes(query))) ids.add(icon.name);
    }
    visible = [...ids].map(id => buttons.get(id)).filter(Boolean);
    grid.replaceChildren(...visible);
    const current = buttons.get(selected);
    focusable(visible.includes(current) ? current : visible[0]);
    grid.scrollTop = 0;
    document.querySelector("#icon-count").textContent = visible.length
      ? `${visible.length} icon${visible.length === 1 ? "" : "s"}`
      : "No icons found. Try another word.";
  });
  for (const button of visible) button.disabled = false;
  search.disabled = false;

  // Only scroll the thumbnail pane. Leave the page and keyboard focus in place.
  return name => {
    const tile = buttons.get(name);
    if (!tile || !grid.contains(tile)) return;
    focusable(tile);
    if (grid.scrollHeight > grid.clientHeight) {
      grid.scrollTop = tile.offsetTop - (grid.clientHeight - tile.offsetHeight) / 2;
    }
  };
}

async function readData(file) {
  const response = await fetch(new URL(file, import.meta.url));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function initCatalog() {
  const [icons, semantics, { createIconSearch }] = await Promise.all([
    readData("../../icons.json"), readData("../../semantics.json"), import("../../search.mjs"),
  ]);
  const byName = new Map(icons.map(icon => [icon.name, icon]));
  const centerTile = enableSearch(icons, createIconSearch(semantics), byName);
  select(byName.get(selected));
  centerTile(selected);
  play.disabled = false;
}

initCatalog().catch(() => {
  grid.inert = true;
  message.textContent = "The demo did not load. Reload the page to try again.";
});

const loadTrack = () => import("./track.js").then(m => m.initTracking()).catch(() => {});
if (document.readyState === "complete") loadTrack();
else window.addEventListener("load", loadTrack, { once: true });
