// Chapter 3 ("Now make the next one.") interactive controller.
// Drives the live `message-circle` icon program sliders, smooth Fit correction,
// and the 5-decision animation stepper backed by site/engine/player.mjs.

import { parseIconSvg } from "../catalog-meta.mjs";

const DEG = Math.PI / 180;
const FIT_DURATION_MS = 320;
const DEFAULT_DATA_URL = new URL("./program-demo-data.json", import.meta.url).href;

function fmt(value, precision = 2) {
  const scaled = Math.round(value * 10 ** precision) / 10 ** precision;
  const clean = Math.abs(scaled) < 1e-9 ? 0 : scaled;
  return Number.isInteger(clean) ? String(clean) : clean.toFixed(precision).replace(/\.?0+$/, "");
}

/** Exact bubble arc path matching scripts/icon-program/geometry.mjs for smooth Fit interpolation. */
export function bubblePathFor(r, tail, spread) {
  const c = Math.abs(r - 9) < 1e-6 ? 11.53 : Number((11.53 + (9 - r) * 0.15).toFixed(2));
  const mid = Math.atan2(tail - c, tail - c);
  const half = (spread / 2) * DEG;
  const x0 = c + r * Math.cos(mid - half);
  const y0 = c + r * Math.sin(mid - half);
  const x1 = c + r * Math.cos(mid + half);
  const y1 = c + r * Math.sin(mid + half);
  return `M${fmt(x0)} ${fmt(y0)}A${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(x1)} ${fmt(y1)}L${fmt(tail)} ${fmt(tail)}Z`;
}

/** Format the concise 10-line program snippet shown beside the sliders. */
export function formatProgramSnippet(r, tail, spread) {
  const c = Math.abs(r - 9) < 1e-6 ? 11.53 : Number((11.53 + (9 - r) * 0.15).toFixed(2));
  const t = fmt(tail);
  return [
    `export default {`,
    `  id: "message-circle", class: "round",`,
    `  parts: {`,
    `    bubble: {`,
    `      type: "arc", cx: ${fmt(c)}, cy: ${fmt(c)}, r: ${fmt(r)},`,
    `      opening: { toward: [${t}, ${t}], spreadDeg: ${fmt(spread)} },`,
    `      tailTo: [${t}, ${t}], closed: true,`,
    `    },`,
    `  },`,
    `}`,
  ].join("\n");
}

/** Decode one compact state tuple from program-demo-data.json. */
export function readState(data, ri, ti, si) {
  const tailLen = data.sliders.tail.values.length;
  const spreadLen = data.sliders.spread.values.length;
  const idx = (ri * tailLen + ti) * spreadLen + si;
  const [d, verdictIndex, extent, coverage, light16] = data.states[idx];
  const meta = data.verdicts[verdictIndex];
  const r = data.sliders.r.values[ri];
  const tail = data.sliders.tail.values[ti];
  const spread = data.sliders.spread.values[si];
  const fix = proposeFix(meta.id, { r, tail, spread, light16, light16Min: data.classLimits.light16Min });
  return { d, ok: meta.ok, verdict: meta.text, rule: meta.rule, extent, coverage, light16, fix };
}

function proposeFix(verdictId, { r, tail, spread, light16, light16Min }) {
  if (verdictId === "ok") return "";
  if (verdictId === "large") {
    if (r > 9) return `bubble: reduce r from ${fmt(r)} to 9 (-${fmt(r - 9)}u)`;
    return `bubble: pull tailTo from [${fmt(tail)}, ${fmt(tail)}] to [21, 21]`;
  }
  if (verdictId === "gap16") {
    if (spread < 32) return `bubble: widen spreadDeg from ${fmt(spread)}° to 40.5° (16 px opening ${Math.round(light16 * 100)}% < ${Math.round(light16Min * 100)}%)`;
    return `bubble: move tailTo from [${fmt(tail)}, ${fmt(tail)}] to [21, 21] so the tail clears the rim`;
  }
  if (verdictId === "small") {
    return `bubble: increase r from ${fmt(r)} to 9 (+${fmt(9 - r)}u)`;
  }
  return "bubble: set r = 9 and tailTo = [21, 21]";
}

function easeOutCubic(u) {
  const inv = 1 - Math.max(0, Math.min(1, u));
  return 1 - inv * inv * inv;
}

function activeRunCount(player) {
  if (!player) return 0;
  if (typeof player.getStats === "function") return player.getStats().activeRuns ?? 0;
  if (player._activeSlotSet) return player._activeSlotSet.size;
  return 0;
}

/**
 * Initialize Chapter 3 inside `sectionEl`.
 *
 * Options:
 * - `loadEngine`: async () => player | { player, stories } (integrates cleanly with app.js)
 * - `player`, `stories`: pre-loaded engine instances (optional)
 * - `data`: pre-loaded program-demo-data.json object (optional; otherwise fetched lazily)
 * - `dataUrl`: custom JSON URL (optional)
 * - `reduce`: MediaQueryList for prefers-reduced-motion (optional)
 */
export async function initProgramChapter(sectionEl, options = {}) {
  if (!sectionEl) return { dispose() {} };

  const data = options.data ?? await fetch(options.dataUrl ?? DEFAULT_DATA_URL).then((res) => {
    if (!res.ok) throw new Error(`program-chapter: failed to load data (${res.status})`);
    return res.json();
  });

  const reduce = options.reduce ?? (typeof matchMedia === "function"
    ? matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false, addEventListener() {}, removeEventListener() {} });

  const cleanups = [];
  const listen = (el, type, fn, opts) => {
    if (!el) return;
    el.addEventListener(type, fn, opts);
    cleanups.push(() => el.removeEventListener(type, fn, opts));
  };

  // --- Sliders & live preview nodes ---
  const sliderEls = {
    r: sectionEl.querySelector('[data-program-slider="r"], #program-r'),
    tail: sectionEl.querySelector('[data-program-slider="tail"], #program-tail'),
    spread: sectionEl.querySelector('[data-program-slider="spread"], #program-spread'),
  };
  const valueEls = {
    r: sectionEl.querySelector('[data-program-value="r"]'),
    tail: sectionEl.querySelector('[data-program-value="tail"]'),
    spread: sectionEl.querySelector('[data-program-value="spread"]'),
  };
  const codeEl = sectionEl.querySelector("[data-program-code]");
  const verdictEl = sectionEl.querySelector("[data-program-verdict]");
  const metricsEl = sectionEl.querySelector("[data-program-metrics]");
  const fixEl = sectionEl.querySelector("[data-program-fix]");
  const fitBtn = sectionEl.querySelector("[data-program-fit]");
  const livePaths = [...sectionEl.querySelectorAll("[data-program-live-path], [data-program-path]")];

  // Hydrate neighbour slots if the markup left placeholders or <use>.
  const neighborMap = new Map((data.neighbors ?? []).map((n) => [n.id, n]));
  for (const el of sectionEl.querySelectorAll("[data-program-neighbor]")) {
    const id = el.getAttribute("data-program-neighbor");
    const entry = neighborMap.get(id);
    if (!entry) continue;
    const px = Number(el.getAttribute("data-size")) || 24;
    const svg = px <= 16 && entry.compactSvg ? entry.compactSvg : entry.svg;
    el.replaceChildren(parseIconSvg(svg, { size: px }));
  }

  let [ri, ti, si] = data.fitIndices;
  let fitRaf = null;

  const sliderKeys = ["r", "tail", "spread"];
  sliderKeys.forEach((key, idx) => {
    const input = sliderEls[key];
    if (!input) return;
    const def = data.sliders[key];
    input.min = "0";
    input.max = String(def.values.length - 1);
    input.step = "1";
    input.value = String(data.fitIndices[idx]);
    input.disabled = false;
  });

  function cancelFitAnim() {
    if (fitRaf !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(fitRaf);
    }
    fitRaf = null;
  }

  function applyVisuals({ r, tail, spread, d }) {
    for (const path of livePaths) path.setAttribute("d", d);
    if (codeEl) codeEl.textContent = formatProgramSnippet(r, tail, spread);
    const vals = { r, tail, spread };
    for (const key of sliderKeys) {
      const unit = data.sliders[key].unit;
      const text = `${fmt(vals[key])}${unit === "°" ? "°" : ` ${unit}`}`;
      if (valueEls[key]) valueEls[key].textContent = text;
      if (sliderEls[key]) sliderEls[key].setAttribute("aria-valuetext", text);
    }
  }

  function renderState(nextRi, nextTi, nextSi) {
    ri = Math.max(0, Math.min(data.sliders.r.values.length - 1, Math.round(nextRi)));
    ti = Math.max(0, Math.min(data.sliders.tail.values.length - 1, Math.round(nextTi)));
    si = Math.max(0, Math.min(data.sliders.spread.values.length - 1, Math.round(nextSi)));

    const r = data.sliders.r.values[ri];
    const tail = data.sliders.tail.values[ti];
    const spread = data.sliders.spread.values[si];
    const state = readState(data, ri, ti, si);

    if (sliderEls.r) sliderEls.r.value = String(ri);
    if (sliderEls.tail) sliderEls.tail.value = String(ti);
    if (sliderEls.spread) sliderEls.spread.value = String(si);

    applyVisuals({ r, tail, spread, d: state.d });

    const stateTag = state.ok ? "ok" : "warn";
    sectionEl.dataset.programState = stateTag;
    if (verdictEl) {
      verdictEl.textContent = state.verdict;
      verdictEl.dataset.state = stateTag;
    }
    if (metricsEl) {
      metricsEl.textContent = `${state.extent} × ${state.extent} u · ${(state.coverage * 100).toFixed(1)}% ink · 16 px opening ${Math.round(state.light16 * 100)}%`;
    }
    if (fixEl) {
      fixEl.textContent = state.fix;
      fixEl.hidden = !state.fix;
    }
    if (fitBtn) {
      const isFit = ri === data.fitIndices[0] && ti === data.fitIndices[1] && si === data.fitIndices[2];
      fitBtn.disabled = isFit;
    }
  }

  function onSliderInput() {
    cancelFitAnim();
    renderState(
      sliderEls.r ? Number(sliderEls.r.value) : ri,
      sliderEls.tail ? Number(sliderEls.tail.value) : ti,
      sliderEls.spread ? Number(sliderEls.spread.value) : si,
    );
  }

  for (const key of sliderKeys) listen(sliderEls[key], "input", onSliderInput);

  // Smooth Fit animation back to canonical fitted state (instant under reduced motion).
  function runFit() {
    cancelFitAnim();
    const [targetRi, targetTi, targetSi] = data.fitIndices;
    if (ri === targetRi && ti === targetTi && si === targetSi) return;

    if (reduce.matches || typeof requestAnimationFrame !== "function") {
      renderState(targetRi, targetTi, targetSi);
      return;
    }

    const fromR = data.sliders.r.values[ri];
    const fromT = data.sliders.tail.values[ti];
    const fromS = data.sliders.spread.values[si];
    const toR = data.sliders.r.values[targetRi];
    const toT = data.sliders.tail.values[targetTi];
    const toS = data.sliders.spread.values[targetSi];
    const startTs = performance.now();

    const step = (now) => {
      const u = Math.min(1, (now - startTs) / FIT_DURATION_MS);
      const k = easeOutCubic(u);
      const curR = fromR + (toR - fromR) * k;
      const curT = fromT + (toT - fromT) * k;
      const curS = fromS + (toS - fromS) * k;

      if (u >= 1) {
        fitRaf = null;
        renderState(targetRi, targetTi, targetSi);
        return;
      }

      if (sliderEls.r) sliderEls.r.value = String(Math.round(ri + (targetRi - ri) * k));
      if (sliderEls.tail) sliderEls.tail.value = String(Math.round(ti + (targetTi - ti) * k));
      if (sliderEls.spread) sliderEls.spread.value = String(Math.round(si + (targetSi - si) * k));
      applyVisuals({ r: curR, tail: curT, spread: curS, d: bubblePathFor(curR, curT, curS) });
      fitRaf = requestAnimationFrame(step);
    };
    fitRaf = requestAnimationFrame(step);
  }

  listen(fitBtn, "click", runFit);

  for (const presetBtn of sectionEl.querySelectorAll("[data-program-preset]")) {
    listen(presetBtn, "click", () => {
      cancelFitAnim();
      const parts = presetBtn.getAttribute("data-program-preset").split(",").map(Number);
      if (parts.length === 3 && parts.every(Number.isFinite)) renderState(parts[0], parts[1], parts[2]);
    });
  }

  renderState(ri, ti, si);

  // --- "Animate it" 5-decision stepper on message-circle ---
  const stepBtns = [...sectionEl.querySelectorAll("[data-program-step]")];
  const stepTitleEl = sectionEl.querySelector("[data-program-step-title]");
  const stepLabelEl = sectionEl.querySelector("[data-program-step-label]");
  const stepBodyEl = sectionEl.querySelector("[data-program-step-body]");
  const stepDetailEl = sectionEl.querySelector("[data-program-step-detail]");
  const animSlot = sectionEl.querySelector("[data-program-anim-slot]");
  const playBtn = sectionEl.querySelector("[data-program-anim-play]");
  const stopBtn = sectionEl.querySelector("[data-program-anim-stop]");
  const animStatusEl = sectionEl.querySelector("[data-program-anim-status]");

  const canonicalState = readState(data, ...data.fitIndices);
  const canonicalSvgText = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${canonicalState.d}"></path></svg>`;

  if (animSlot) {
    const slotPx = Number(animSlot.getAttribute("data-size")) || 48;
    animSlot.replaceChildren(parseIconSvg(canonicalSvgText, { size: slotPx }));
  }

  let activeStep = 0;
  function selectStep(index) {
    const steps = data.animationSteps ?? [];
    if (!steps.length) return;
    activeStep = Math.max(0, Math.min(steps.length - 1, index));
    const entry = steps[activeStep];
    for (const btn of stepBtns) {
      const idx = Number(btn.getAttribute("data-program-step"));
      const on = idx === activeStep;
      btn.setAttribute("aria-pressed", String(on));
      if (btn.getAttribute("role") === "tab") btn.setAttribute("aria-selected", String(on));
    }
    if (stepTitleEl) stepTitleEl.textContent = `${entry.step}. ${entry.title}`;
    if (stepLabelEl) stepLabelEl.textContent = entry.label;
    if (stepBodyEl) stepBodyEl.textContent = entry.summary;
    if (stepDetailEl) stepDetailEl.textContent = entry.detail;
  }

  for (const btn of stepBtns) {
    btn.disabled = false;
    listen(btn, "click", () => selectStep(Number(btn.getAttribute("data-program-step"))));
  }
  selectStep(0);

  let enginePlayer = options.player ?? null;
  let enginePromise = null;
  let slotBindingDispose = null;
  let activeRun = null;

  async function ensurePlayer() {
    if (enginePlayer) return enginePlayer;
    if (!enginePromise) {
      enginePromise = (async () => {
        if (typeof options.loadEngine === "function") {
          const loaded = await options.loadEngine();
          enginePlayer = loaded?.player ?? loaded;
        } else {
          const [{ IconMotionPlayer }, { ICON_STORIES }] = await Promise.all([
            import("../engine/player.mjs"),
            import("../engine/stories.mjs"),
          ]);
          enginePlayer = new IconMotionPlayer(ICON_STORIES, { offscreenPolicy: "stop", hiddenPolicy: "stop" });
        }
        return enginePlayer;
      })().catch((err) => {
        enginePromise = null;
        throw err;
      });
    }
    return enginePromise;
  }

  function updateAnimControls() {
    const reduced = Boolean(reduce.matches);
    if (playBtn) playBtn.disabled = reduced;
    if (stopBtn) stopBtn.disabled = reduced || !activeRun;
    if (reduced && animStatusEl) animStatusEl.textContent = "Reduced motion is on — showing exact static icon.";
  }

  async function playAnimation() {
    if (reduce.matches || !animSlot) return;
    const player = await ensurePlayer();
    if (!slotBindingDispose) {
      slotBindingDispose = player.bindHost(new EventTarget(), animSlot, "message-circle");
    }
    const run = player.playSlot(animSlot, { restart: true, releaseAfterHold: false });
    if (!run) return;
    activeRun = run;
    if (stopBtn) stopBtn.disabled = false;
    run.onTime((ms, duration, state) => {
      if (animStatusEl) {
        animStatusEl.textContent = state === "held"
          ? `Held at ${Math.round(duration)} ms — press Stop now to return to rest.`
          : `${Math.round(ms)} / ${Math.round(duration)} ms`;
      }
    });
    run.onDone((finalState) => {
      if (activeRun === run) activeRun = null;
      if (stopBtn) stopBtn.disabled = true;
      if (animStatusEl && finalState === "finished") {
        animStatusEl.textContent = `Returned to exact static icon (${activeRunCount(player)} active runs).`;
      }
    });
  }

  function stopAnimationNow() {
    if (!enginePlayer || !animSlot) return;
    const stoppedAt = activeRun ? Math.round(activeRun.currentTime) : 0;
    enginePlayer.stopSlot(animSlot);
    activeRun = null;
    if (stopBtn) stopBtn.disabled = true;
    if (animStatusEl) {
      animStatusEl.textContent = `Stopped at ${stoppedAt} ms — back on exact static icon (${activeRunCount(enginePlayer)} active runs).`;
    }
  }

  listen(playBtn, "click", () => {
    playAnimation().catch(() => {
      if (animStatusEl) animStatusEl.textContent = "Motion did not load. Press Play to try again.";
    });
  });
  listen(stopBtn, "click", stopAnimationNow);

  const onReduceChange = () => {
    if (reduce.matches) stopAnimationNow();
    updateAnimControls();
  };
  reduce.addEventListener("change", onReduceChange);
  cleanups.push(() => reduce.removeEventListener("change", onReduceChange));
  updateAnimControls();

  return {
    renderState,
    runFit,
    selectStep,
    playAnimation,
    stopAnimationNow,
    dispose() {
      cancelFitAnim();
      if (enginePlayer && animSlot) enginePlayer.stopSlot(animSlot);
      slotBindingDispose?.();
      slotBindingDispose = null;
      for (const fn of cleanups.splice(0)) fn();
    },
  };
}

export const init = initProgramChapter;
