// Shared icon categorization & metadata for both sticker sheets.

export const SET_ORDER = [
  { id: "core", title: "Core" },
  { id: "lucide", title: "Lucide" },
  { id: "foundation", title: "Foundation" },
  { id: "product", title: "Product" },
];

export const CATEGORY_ORDER = [
  { id: "navigation", title: "Navigation & arrows" },
  { id: "files", title: "Files & folders" },
  { id: "actions", title: "Actions & editing" },
  { id: "status", title: "Status & feedback" },
  { id: "communication", title: "Communication & people" },
  { id: "layout", title: "Layout & data" },
  { id: "tools", title: "Tools & media" },
  { id: "foundation", title: "Design foundations" },
];

const CATEGORY_BY_NAME = {
  // Navigation & arrows
  "arrow-left": "navigation",
  "arrow-right": "navigation",
  "arrow-up": "navigation",
  "arrow-up-right": "navigation",
  "chat-collapse": "navigation",
  "chat-expand": "navigation",
  "chevron-down": "navigation",
  "chevron-left": "navigation",
  "chevron-right": "navigation",
  "chevrons-up-down": "navigation",
  "compass": "navigation",
  "corner-down-left": "navigation",
  "corner-up-left": "navigation",
  "disclosure-caret": "navigation",
  "download-chevron": "navigation",
  "external-link": "navigation",
  "globe": "navigation",
  "home": "navigation",
  "map": "navigation",
  "map-pin": "navigation",
  "menu": "navigation",
  "move": "navigation",
  "route": "navigation",
  "search": "navigation",
  "sign-in-door": "navigation",

  // Files & folders
  "archive": "files",
  "book-open": "files",
  "bookmark": "files",
  "clipboard-check": "files",
  "copy": "files",
  "file": "files",
  "file-code-2": "files",
  "file-pen": "files",
  "file-text": "files",
  "file-x-2": "files",
  "folder": "files",
  "folder-open": "files",
  "folder-plus": "files",
  "paperclip": "files",
  "save": "files",
  "source-app-artifact": "files",
  "source-app-doc": "files",
  "source-diff": "files",
  "source-wiki": "files",
  "workspace-folder": "files",

  // Actions & editing
  "check": "actions",
  "ellipsis": "actions",
  "grip": "actions",
  "link-2": "actions",
  "list-checks": "actions",
  "list-collapse": "actions",
  "lock": "actions",
  "mac-app-download": "actions",
  "minus": "actions",
  "pen-tool": "actions",
  "pencil": "actions",
  "pin": "actions",
  "pin-filled": "actions",
  "pin-off": "actions",
  "plus": "actions",
  "power": "actions",
  "refresh-cw": "actions",
  "rotate-ccw": "actions",
  "share": "actions",
  "sliders": "actions",
  "sliders-horizontal": "actions",
  "source-link": "actions",
  "square-pen": "actions",
  "square-plus": "actions",
  "task-inline-check": "actions",
  "task-selection-check": "actions",
  "trash-2": "actions",
  "unplug": "actions",
  "upload-cloud": "actions",
  "wand-2": "actions",
  "x": "actions",

  // Status & feedback
  "bell": "status",
  "circle-alert": "status",
  "circle-check": "status",
  "circle-dot": "status",
  "circle-help": "status",
  "circle-stop": "status",
  "circle-x": "status",
  "download-shield": "status",
  "flag": "status",
  "heart": "status",
  "info": "status",
  "loader-circle": "status",
  "minus-circle": "status",
  "shield-alert": "status",
  "shield-check": "status",
  "sparkles": "status",
  "star": "status",
  "star-filled": "status",
  "thumbs-down": "status",
  "thumbs-up": "status",
  "triangle-alert": "status",
  "wifi-off": "status",

  // Communication & people
  "assistant-monogram-cc": "communication",
  "assistant-monogram-g": "communication",
  "assistant-monogram-m": "communication",
  "at-sign": "communication",
  "bot": "communication",
  "contact-round": "communication",
  "hand": "communication",
  "invite-person": "communication",
  "mail": "communication",
  "message-circle": "communication",
  "microphone": "communication",
  "paper-plane": "communication",
  "paper-plane-filled": "communication",
  "phone": "communication",
  "shared-space": "communication",
  "smile": "communication",
  "smile-plus": "communication",
  "users": "communication",

  // Layout & data
  "bar-chart-3": "layout",
  "blocks": "layout",
  "calendar": "layout",
  "columns-2": "layout",
  "gauge": "layout",
  "git-branch": "layout",
  "git-fork": "layout",
  "git-pull-request": "layout",
  "layers": "layout",
  "layers-3": "layout",
  "layout-template": "layout",
  "overview-grid": "layout",
  "panel-left": "layout",
  "panel-left-open": "layout",
  "panel-right": "layout",
  "panel-right-open": "layout",
  "panel-top-open": "layout",
  "presentation": "layout",
  "qr-code": "layout",
  "rows-3": "layout",
  "source-dashboard": "layout",
  "source-visualization": "layout",
  "square": "layout",
  "table-2": "layout",

  // Tools & media
  "aperture": "tools",
  "brain-circuit": "tools",
  "briefcase": "tools",
  "bug": "tools",
  "building-2": "tools",
  "clapperboard": "tools",
  "clock": "tools",
  "code-2": "tools",
  "eye": "tools",
  "flask-conical": "tools",
  "hammer": "tools",
  "history": "tools",
  "image": "tools",
  "lightbulb": "tools",
  "moon": "tools",
  "music-2": "tools",
  "palette": "tools",
  "play": "tools",
  "play-circle": "tools",
  "project-command": "tools",
  "settings": "tools",
  "smartphone": "tools",
  "source-experiment": "tools",
  "sun": "tools",
  "system-appearance": "tools",
  "target": "tools",

  // Design foundations
  "content-quote": "foundation",
  "corner-radius": "foundation",
  "easing-curve": "foundation",
  "icon-keyline": "foundation",
  "spacing-gap": "foundation",
  "theme-contrast": "foundation",
  "type-scale": "foundation",
  "ui-text-scale": "foundation",
  "viewport-resize": "foundation",
};

export function categoryOf(icon) {
  return CATEGORY_BY_NAME[icon.name] || "tools";
}

export function initTheme(toggleBtn) {
  const saved = localStorage.getItem("oil-theme");
  const initial =
    saved === "dark" || saved === "light"
      ? saved
      : window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";

  const apply = (theme) => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("oil-theme", theme);
    if (toggleBtn) {
      const next = theme === "dark" ? "light" : "dark";
      toggleBtn.setAttribute("aria-label", `Switch to ${next} theme`);
      toggleBtn.setAttribute("title", `Switch to ${next} theme`);
      toggleBtn.innerHTML =
        theme === "dark"
          ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
          : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>`;
    }
  };

  apply(initial);
  toggleBtn?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
  });
}

let uidCounter = 0;

/**
 * Parses an SVG markup string into an SVGElement and scopes any internal `id="..."` and `url(#...)`
 * references so multiple rendered instances on one page never collide (e.g. panel-left-open).
 */
export function parseIconSvg(svgMarkup, { size = 24, strokeWidth = null } = {}) {
  const tpl = document.createElement("template");
  let markup = svgMarkup.trim();
  if (markup.includes('id="')) {
    const suffix = `_${++uidCounter}`;
    const ids = [];
    markup = markup.replace(/\bid="([^"]+)"/g, (_, id) => {
      ids.push(id);
      return `id="${id}${suffix}"`;
    });
    for (const id of ids) {
      markup = markup.replaceAll(`url(#${id})`, `url(#${id}${suffix})`);
    }
  }
  tpl.innerHTML = markup;
  const svg = tpl.content.firstElementChild;
  if (!svg) return null;
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.style.overflow = "visible";

  if (strokeWidth !== null && svg.getAttribute("stroke-width")) {
    const orig = Number(svg.getAttribute("stroke-width"));
    if (orig > 0) {
      const ratio = Number(strokeWidth) / orig;
      svg.setAttribute("stroke-width", String(strokeWidth));
      svg.querySelectorAll("[stroke-width]").forEach((el) => {
        const w = Number(el.getAttribute("stroke-width"));
        if (w > 0) el.setAttribute("stroke-width", String(Math.round(w * ratio * 1000) / 1000));
      });
    }
  }
  return svg;
}
