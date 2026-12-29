/** Open Icon Library stories — category: containers ({{groupCount}} icons). */
/**
 * Pure-flat @matteodotsui storytelling standard (L-59..L-62):
 * - Pure flat `currentColor` ink only; zero glows, gradients, shadows, 3D, or stroke scaling
 * - True SVG anatomy: `<mask>` geometric occlusion, coupled 2-body springs, welded path morphs, real hinges
 * - Zero wrong-way wind-ups (`anticipate: 0`, L-43), calm Ma breath at the iconic silhouette beat (L-61)
 * - Held open poses (`holds: true`, L-39) for containers/panels/lids that open into a state
 */

import {
  EASES,
  MOTION,
  SPRINGS,
  addClipRect,
  addExtra,
  addMask,
  arcLunge,
  breathe,
  explodePath,
  go,
  hinge,
  lerp,
  lunge,
  settle,
  shapeContainer,
  solidFillStory,
  swing,
  wrapPart,
  wrapWhole,
} from "../story-builders.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";
const f2 = (n) => n.toFixed(2);

/**
 * Shared page flip for `book-open` and `source-wiki`.
 * The turning leaf is the glyph's OWN right page: its outline is sampled from the book path (every
 * point right of the spine) and its text lines are the glyph's right-page lines. Each frame maps
 * x → spine + (x − spine)·cos(πp) (foreshortening) and lifts the outer edge up to 1.8u, so at p = 0
 * the leaf coincides with the right page and at p = 1 with the mirrored left page (text included).
 * A flat mask hides the book under the leaf, so nothing snaps or fades.
 */
function animateBookPageFlip(svg, ctx) {
  const sw = svg.getAttribute("stroke-width") || "2";
  const c = shapeContainer(svg);
  let kids = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
  if (!kids.length) return;
  const area = (el) => {
    const b = el.getBBox();
    return b.width * b.height;
  };
  const outline = kids.reduce((m, el) => (area(el) > area(m) ? el : m), kids[0]);
  const ob = outline.getBBox();
  const spine = ob.x + ob.width / 2;
  // Text lines: small paths entirely right of the spine (compound text paths are split first).
  for (const el of kids) {
    if (el === outline || (el.getAttribute("d") || "").split(/[Mm]/).length <= 2) continue;
    explodePath(el);
  }
  kids = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
  const lines = kids
    .filter((el) => el !== outline)
    .map((el) => ({ el, b: el.getBBox() }))
    .filter(({ b }) => b.x > spine + 0.5 && b.height < 0.5)
    .map(({ el }) => {
      const L = el.getTotalLength();
      return [el.getPointAtLength(0), el.getPointAtLength(L)];
    });

  // Sample the outline and keep the contiguous run of points on the right of the spine.
  const L = outline.getTotalLength();
  const N = 160;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const q = outline.getPointAtLength((L * i) / N);
    pts.push([q.x, q.y]);
  }
  const right = pts.map(([x]) => x >= spine - 0.01);
  let start = right.findIndex((r, i) => r && !right[(i - 1 + N) % N]);
  if (start < 0) start = 0;
  const chain = [];
  for (let k = 0; k < N && right[(start + k) % N]; k++) chain.push(pts[(start + k) % N]);
  if (chain.length < 4) return;

  const { id: maskId, mask } = addMask(svg, { x: -4, y: -6, width: 32, height: 32 });
  const baseGroup = document.createElementNS(SVG_NS, "g");
  baseGroup.dataset.fxPart = "true";
  baseGroup.setAttribute("mask", `url(#${maskId})`);
  const all = [...c.children].filter((el) => el.tagName.toLowerCase() !== "defs");
  c.insertBefore(baseGroup, all[0]);
  for (const el of all) baseGroup.appendChild(el);
  const occluder = addExtra(mask, "path", { d: "", fill: "black", stroke: "black", "stroke-width": "1.2" });
  const leaf = addExtra(c, "g", { fill: "none", stroke: "currentColor", "stroke-width": sw, "stroke-linecap": "round", "stroke-linejoin": "round" });
  const edge = addExtra(leaf, "path", { d: "" });
  const text = lines.map(() => addExtra(leaf, "path", { d: "" }));
  const half = Math.max(1, ob.x + ob.width - spine);

  ctx.morph({
    duration: 800,
    onUpdate(u) {
      if (u <= 0 || u >= 1) {
        edge.setAttribute("d", "");
        occluder.setAttribute("d", "");
        text.forEach((t) => t.setAttribute("d", ""));
        return;
      }
      // Gentle Ma pause near the upright page crest (p = 0.5) before settling flush onto the left page
      const base = EASES.inOut(u);
      const p = base + 0.07 * Math.sin(2 * Math.PI * base);
      const cos = Math.cos(Math.PI * p);
      const lift = -1.8 * Math.sin(Math.PI * p);
      const map = ([x, y]) => [spine + (x - spine) * cos, y + (lift * (x - spine)) / half];
      const m = chain.map(map);
      const d = `M${m.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`;
      edge.setAttribute("d", d);
      occluder.setAttribute("d", `${d}L${spine} ${m[m.length - 1][1].toFixed(2)}L${spine} ${m[0][1].toFixed(2)}Z`);
      text.forEach((t, i) => {
        const [a, b] = lines[i].map((q) => map([q.x, q.y]));
        t.setAttribute("d", `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`);
      });
    },
  });
}

/** Shared pure-flat `<mask>`-occluded folder pocket opener for `folder` and `workspace-folder` (L-39, L-59). */
function animateFolderOpen(svg, ctx) {
  const origPath = svg.querySelector("path");
  if (!origPath) return;

  const { id: maskId, mask } = addMask(svg, { x: -2, y: -2, width: 28, height: 28 });
  const backGroup = document.createElementNS(SVG_NS, "g");
  backGroup.dataset.fxPart = "true";
  backGroup.setAttribute("mask", `url(#${maskId})`);
  origPath.parentNode.insertBefore(backGroup, origPath);
  backGroup.appendChild(origPath);

  // Masks everything below the tilting front pocket lip so the back tab stays crisp with zero double-wall
  const occluder = addExtra(mask, "path", {
    d: "M2 19 L2 7.4 H24 V24 H2 Z",
    fill: "black",
    stroke: "black",
    "stroke-width": "2.4",
    opacity: "0",
  });

  // Explicit stroke attributes ensure `workspace-folder` (whose <svg> omits stroke-width) matches `folder`
  const pocket = addExtra(svg, "path", {
    d: "M2 19 V9 A2 2 0 0 1 4 7 H20 A2 2 0 0 1 22 9 V19 A2 2 0 0 1 20 21 H4 A2 2 0 0 1 2 19 Z",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    opacity: "0",
  });

  const easeOpen = settle(1, { from: 0, spring: SPRINGS.firm, within: 340 });

  ctx.morph({
    duration: 340,
    onUpdate(u, ms) {
      const k = Math.max(0, easeOpen(ms));
      const lx = lerp(2, 5.2, k);
      const ly = lerp(19, 14.2, k);
      const tlx = lerp(2.2, 6.8, k);
      const tly = lerp(8.0, 11.4, k);
      const topY = lerp(7.2, 10.6, k);
      const tStart = lerp(4.2, 8.6, k);
      const rTopX = lerp(22, 21.8, k);
      const rTopY = lerp(9.0, 12.6, k);
      const rBotX = lerp(22, 20.3, k);
      const rBotY = lerp(19, 19.2, k);
      const bRight = lerp(20, 18.4, k);

      const topEdge = `M2 19 L${lx.toFixed(2)} ${ly.toFixed(2)} L${tlx.toFixed(2)} ${tly.toFixed(2)} Q${(tStart - 0.8).toFixed(2)} ${topY.toFixed(2)} ${tStart.toFixed(2)} ${topY.toFixed(2)} H20`;
      pocket.setAttribute(
        "d",
        `${topEdge} A2 2 0 0 1 ${rTopX.toFixed(2)} ${rTopY.toFixed(2)} L${rBotX.toFixed(2)} ${rBotY.toFixed(2)} A2 2 0 0 1 ${bRight.toFixed(2)} 21 H4 A2 2 0 0 1 2 19 Z`
      );
      occluder.setAttribute("d", `${topEdge} H24 V24 H2 Z`);
      const vis = u < 0.1 ? u / 0.1 : 1;
      pocket.style.opacity = vis.toFixed(3);
      occluder.style.opacity = vis.toFixed(3);
    },
  });
}
