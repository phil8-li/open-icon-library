import { parseIconSvg } from "../catalog-meta.mjs";

function parts(value) {
  const tokens = value.match(/[a-z]|[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi);
  // The old rotate arrowhead ends with an absolute H, the new one with h.
  // After a vertical move, its current x is still the starting x.
  if (tokens[0] === "M" && tokens[3] === "v" && tokens[5] === "H") {
    tokens[5] = "h";
    tokens[6] = String(tokens[6] - tokens[1]);
  }
  return tokens;
}

// The generator checks part order and path signatures. Keep separators between
// numbers: the minus sign in a compact path like "l5-4" can disappear mid-tween.
function tween(svg, next) {
  const updates = [];
  for (const [i, part] of Array.from(svg.children).entries()) {
    for (const { name, value } of next.children[i].attributes) {
      const start = part.getAttribute(name);
      if (start === value) continue;
      const from = parts(start);
      const to = parts(value);
      updates.push(t => {
        const frame = to.map((v, j) => v === from[j] ? v : Number(from[j]) + t * (v - from[j]));
        part.setAttribute(name, t === 1 ? value : frame.join(" "));
      });
    }
  }
  return updates;
}

export function init(section, { icons }, reduce) {
  const buttons = Array.from(section.querySelectorAll(".proof button"));
  const [drawing, sizes] = section.querySelectorAll("[data-tabs]");
  const boxes = section.querySelector("#boxes");
  const [label, before, after] = section.querySelector("#ink").children;
  let variant = "after", size = 24, selected = icons["link-2"], frame;

  function measurement(master) {
    const { width, height, coveragePct } = size === 16 && master.compact ? master.compact : master;
    return `${width} × ${height} u (${coveragePct}% ink)`;
  }
  function inspect(icon) {
    selected = icon;
    label.textContent = `${icon.id} · ${icon.opticalClass}`;
    const draft = icon.id === "keyboard-hide" ? " (unreleased first draft)" : "";
    before.textContent = `Before ${measurement(icon.before)}${draft}`;
    after.textContent = `→ After ${measurement(icon.after)}`;
  }

  function render(animate = false) {
    cancelAnimationFrame(frame);
    const updates = [];
    for (const button of buttons) {
      const icon = icons[button.getAttribute("aria-label")];
      const master = icon[variant];
      const compact = size === 16 && master.compactSvg;
      const next = parseIconSvg(compact || master.svg, { size });
      const compatible = compact ? icon.compactMorphable : icon.morphable || icon.id === "rotate-ccw";
      if (animate && !reduce.matches && compatible) {
        updates.push(...tween(button.firstElementChild, next));
      } else {
        button.replaceChildren(next);
      }
    }
    if (!updates.length) return;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 300));
      for (const update of updates) update(t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  render();
  for (const button of buttons) {
    const icon = icons[button.getAttribute("aria-label")];
    for (const event of ["pointerenter", "focus", "click"]) {
      button.addEventListener(event, () => inspect(icon));
    }
  }
  drawing.addEventListener("tabs:change", ({ detail }) => {
    if (detail.value === variant) return;
    variant = detail.value;
    render(true);
  });
  sizes.addEventListener("tabs:change", ({ detail }) => {
    size = Number(detail.value);
    section.style.setProperty("--px", `${size}px`);
    render();
    inspect(selected);
  });
  boxes.addEventListener("click", () => {
    boxes.setAttribute("aria-pressed", String(section.toggleAttribute("data-boxes")));
  });
  reduce.addEventListener("change", () => render());
  for (const button of section.querySelectorAll("button")) button.disabled = false;
}
