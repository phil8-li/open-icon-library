import { initFamily, announce } from "./family-motion.js";
import { parseIconSvg } from "../catalog-meta.mjs";

initFamily();

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const drawing = document.querySelector(".drawing");
const keys = document.querySelectorAll(".key");
const search = document.querySelector("#icon-search");
const grid = document.querySelector(".demo-thumbs");
const buttons = new Map([...grid.children].map(button => [button.dataset.value, button]));
const preview = document.querySelector("#preview");
const play = document.querySelector("#play");
const message = document.querySelector("#toast");
const lit = document.querySelector(".lit use");
const field = new Map([...document.querySelectorAll(".field-of-icons use")].map(use =>
  [use.getAttribute("href").split("#icon-")[1], use]));
let selected = "compass";
let disposeStory;
let enginePromise;

// The needle starts at northeast. Cross the angle seam by the shortest path.
let bearing = 0;
const hero = document.querySelector(".hero");
hero.addEventListener("pointermove", event => {
  if (reduce.matches || event.pointerType === "touch" || selected !== "compass") return;
  const box = drawing.getBoundingClientRect();
  const angle = Math.atan2(event.clientY - box.y - box.height / 2, event.clientX - box.x - box.width / 2);
  const delta = angle + Math.PI / 4 - bearing;
  bearing += Math.atan2(Math.sin(delta), Math.cos(delta));
  drawing.style.setProperty("--bearing", `${bearing}rad`);
});
hero.addEventListener("pointerleave", () => {
  bearing = 0;
  drawing.style.removeProperty("--bearing");
});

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
  const { name, aliases, compactSvg } = icon;
  const label = name.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");
  const react = `import { ${aliases[0]} } from "@phil8-li/open-icon-library/react"`;
  disposeStory?.();
  disposeStory = null;
  message.textContent = "";
  drawing.replaceChildren(parseIconSvg(icon.svg));
  drawing.dataset.icon = name;
  for (const key of keys) key.setAttribute("aria-pressed", String(key.dataset.icon === name));
  buttons.get(selected).setAttribute("aria-pressed", "false");
  buttons.get(name).setAttribute("aria-pressed", "true");
  preview.replaceChildren(parseIconSvg(icon.svg, { size: 240 }));
  document.querySelector(".sizes use").setAttribute("href", `./sprite.svg#icon-${name}`);
  const small = document.querySelector(".sizes span:last-child");
  small.hidden = !compactSvg;
  if (compactSvg) small.replaceChildren(parseIconSvg(svgMarkupFor(icon, 16), { size: 16 }), "16 px");
  document.querySelector("#demo-status").textContent = label;
  setCopy("#demo-copy", icon.svg);
  setCopy("#copy-react", react);
  setCopy("#hero-run", icon.svg, `Copy ${label} SVG`);
  setCopy("#footer-run", react, `Copy ${label} for React`);

  // Swap two sprite references instead of duplicating one of the drawings.
  if (selected !== name) {
    const other = field.get(name);
    other.setAttribute("href", lit.getAttribute("href"));
    lit.setAttribute("href", `./sprite.svg#icon-${name}`);
    field.set(selected, other);
    field.set(name, lit);
    selected = name;
  }
}

function enableSearch(icons, rank) {
  const names = icons.map(icon => icon.name);
  let visible = [...buttons.values()];
  const focusable = target => {
    for (const button of visible) button.tabIndex = button === target ? 0 : -1;
  };
  // One tab stop for the entire set. Arrow keys follow the responsive grid.
  grid.addEventListener("keydown", event => {
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const index = visible.indexOf(event.target);
    const next = { ArrowUp: index - columns, ArrowDown: index + columns,
      ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: visible.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = visible[Math.min(visible.length - 1, Math.max(0, next))];
    focusable(target);
    target.focus();
  });
  grid.addEventListener("index:change", event => focusable(buttons.get(event.detail.value)));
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
    visible = [...ids].map(id => buttons.get(id));
    grid.replaceChildren(...visible);
    focusable(visible[0]);
    grid.scrollTop = 0;
    document.querySelector("#icon-count").textContent = visible.length
      ? `${visible.length} icon${visible.length === 1 ? "" : "s"}` : "No icons found. Try another word.";
  });
  for (const button of visible) button.disabled = false;
  search.disabled = false;

  // Only scroll the thumbnail pane. Leave the page and keyboard focus in the hero.
  return name => {
    const tile = buttons.get(name);
    if (!grid.contains(tile)) return;
    focusable(tile);
    grid.scrollTop = tile.offsetTop - (grid.clientHeight - tile.offsetHeight) / 2;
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
  const centerTile = enableSearch(icons, createIconSearch(semantics));
  select(byName.get(selected));
  centerTile(selected);
  play.disabled = false;
  grid.addEventListener("index:change", event => select(byName.get(event.detail.value)));
  for (const key of keys) {
    key.disabled = false;
    key.addEventListener("click", () => {
      const name = key.dataset.icon === selected ? "compass" : key.dataset.icon;
      select(byName.get(name));
      centerTile(name);
      announce(`${name} selected`);
    });
  }
}

initCatalog().catch(() => {
  grid.inert = true;
  message.textContent = "The demo did not load. Reload the page to try again.";
  document.querySelector("#specimen-status").textContent = message.textContent;
});

const loadTrack = () => import("./track.js").then(m => m.initTracking()).catch(() => {});
if (document.readyState === "complete") loadTrack();
else window.addEventListener("load", loadTrack, { once: true });
