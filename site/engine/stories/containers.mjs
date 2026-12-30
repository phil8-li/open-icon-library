/** Open Icon Library stories — category: containers (30 icons). */
/**
 * Pure-flat storytelling standard (L-59..L-62):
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
  keys,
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

export const STORIES = {
  ...{
  // 2. archive (lid + body + handle)
  archive: {
    rung: 1,
    motionClass: "containers",
    means: "an archive box: its lid hinges open",
    says: "The box body holds steady while the lid hinges open 6 degrees on its left rim, staying open while hovered.",
    whyRung: "A container opens clearly using its own lid part on a real hinge (L-37, L-39).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const box = c.children[1];
      const boxD = box ? box.getAttribute("d") || "" : "";
      const wallEnd = boxD.match(/V\s*([\d.]+)\s*$/);
      if (wallEnd) {
        // The right wall's top drops 1.9u as the lid opens, so the open lip shows a clear gap.
        const y0 = Number(wallEnd[1]);
        const open = hinge(1, { dur: 320, spring: MOTION.lid });
        ctx.morph({
          duration: 360,
          onUpdate(_u, ms) {
            const k = Math.max(0, open(ms));
            box.setAttribute("d", k > 0 ? boxD.replace(/V\s*[\d.]+\s*$/, `V${(y0 + 1.9 * k).toFixed(2)}`) : boxD);
          },
        });
      }
      const lid = wrapPart(c.children[0], [4, 8]);
      // Anchored on the left rim hinge; -6° keeps the lid's far corner inside the viewBox (-10° crossed it)
      ctx.track(
        lid,
        {
          rotate: hinge(-6, { dur: 320, spring: MOTION.lid }),
        },
        360
      );
    },
  },
  },

  ...{
  // 11. book-open (pure-flat mask-occluded page flip across the spine, L-56, L-59, L-61)
  "book-open": {
    rung: 1,
    motionClass: "containers",
    means: "an open book: a page flips across the spine",
    says: "A page lifts off the right stack, pauses briefly upright over the spine with flat mask occlusion, and lands flush on the left.",
    whyRung: "Real foreshortened page-flip using flat SVG mask occlusion instead of a tilt or opaque patch (L-56, L-59).",
    holds: false,
    duration: 820,
    animate: animateBookPageFlip,
  },
  },

  ...{
  // 12. bookmark (Instagram-voice save: outline → solid, ink drops in from the top edge, held while hovered)
  bookmark: solidFillStory({
    motionClass: "containers",
    means: "a bookmark: you save it",
    says: "The ribbon outline holds at constant weight while solid ink drops in from its top edge down to the notch, and stays saved while hovered.",
    whyRung: "Saving is a state change: a full-ink copy of the ribbon's own path is revealed top-down behind the untouched outline, like a ribbon pulled down into the page.",
    reveal: "drop",
    duration: 340,
    arrive: 300,
    spring: MOTION.paper,
  }),
  },

  ...{
  // 34. columns-2 (column divider slides cleanly to resize panes, welded to horizontal split)
  "columns-2": {
    rung: 1,
    motionClass: "containers",
    means: "two columns: the pane divider adjusts width",
    says: "The outer frame holds while the vertical divider slides right with its attached split, pauses at the wider layout, and springs home.",
    whyRung: "Morphing the split path directly keeps both dividers welded at constant stroke weight (L-33, L-61).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      const track = lunge(4.2, { anticipate: 0, out: 200, hold: 180, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 800,
        onUpdate(_, ms) {
          const x = (10 + track(ms)).toFixed(2);
          orig.setAttribute("d", `M${x} 2v20M${x} 12H22`);
        },
      });
    },
  },
  },

  ...{
  // 38. copy (front duplicate sheet peels cleanly off the back original)
  copy: {
    rung: 1,
    motionClass: "containers",
    means: "copy sheets: a duplicate peels off the stack",
    says: "The original back sheet holds steady while the front copy slides down-right off it with a slight paper tilt, pauses apart, and settles back.",
    whyRung: "Peeling the front sheet off the anchored back sheet unmistakably reads as duplication (L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children].filter((el) => el.tagName.toLowerCase() !== "defs");
      // The front sheet is the closed shape (rect, or the first path when the sheet is drawn as paths).
      const front = kids.find((el) => el.tagName.toLowerCase() === "rect") || kids[0];
      if (!front) return;
      const fb = front.getBBox();
      const sheet = wrapPart(front, [fb.x + fb.width / 2, fb.y + fb.height / 2]);
      // The duplicate slides down-right off the original (away from the back sheet's open corner),
      // with a slight paper tilt: 1.25u per axis keeps its corner ink inside the viewBox.
      const peel = arcLunge([1.25, 1.25], { bend: 0.4, out: 190, hold: 165, ease: "out", spring: MOTION.paper });
      ctx.track(
        sheet,
        {
          x: peel.x,
          y: peel.y,
          rotate: lunge(3, { at: 35, anticipate: 0, out: 195, hold: 155, ease: "out", spring: MOTION.paper }),
        },
        780
      );
    },
  },
  },

  ...{
  // 42. disclosure-caret (8x8 viewBox triangle turns 90° clockwise around optical centroid and holds open)
  "disclosure-caret": {
    rung: 1,
    motionClass: "containers",
    means: "a disclosure caret: it pivots open to point down",
    says: "The triangle rotates 90 degrees clockwise on its optical center into a firm open detent and stays open while hovered.",
    whyRung: "A disclosure caret pivots into its held open state (L-39).",
    holds: true,
    duration: 280,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [3.6, 4]);
      ctx.track(whole, { rotate: go(90, { dur: 260, ease: "spring", spring: SPRINGS.firm }) }, 280);
    },
  },
  },

  ...{
  // 47. file (coupled dog-ear crease morph welded to top & right sheet edges)
  file: {
    rung: 1,
    motionClass: "containers",
    means: "a document page: its corner dog-ear folds deeper",
    says: "The top-right paper corner creases smoothly deeper while staying welded to the page edges, breathes folded, and unfolds to rest.",
    whyRung: "Coupled path morphing keeps the fold attached to both edges with zero stroke distortion (L-33, L-59).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const sheet = paths[0];
      const fold = paths[1];
      if (!sheet || !fold) return;
      const crease = breathe(2.4, { out: 220, hold: 180, back: 300, outEase: "out", backEase: "inOut" });
      ctx.morph({
        duration: 760,
        onUpdate(_, ms) {
          const d = crease(ms);
          sheet.setAttribute(
            "d",
            `M8 2.5h${(5.3 - d).toFixed(2)}c1 0 1.7.3 2.4 1L20 ${(7.8 + d).toFixed(2)}c.7.7 1 1.4 1 2.4V17c0 3-1.5 4.5-4.5 4.5h-9C4.5 21.5 3 20 3 17V7c0-3 1.5-4.5 5-4.5Z`
          );
          fold.setAttribute(
            "d",
            `M${(14 - d).toFixed(2)} 3v${(4 + d).toFixed(2)}c0 2 1 3 3 3h${(3 + d).toFixed(2)}`
          );
        },
      });
    },
  },
  },

  ...{
  // 54. folder (pure-flat mask-occluded front pocket opens and holds on hover — L-39, L-59)
  folder: {
    rung: 1,
    motionClass: "containers",
    means: "a folder: its front pocket opens",
    says: "The back tab holds while the front pocket unfolds cleanly forward with flat mask occlusion and stays open while hovered.",
    whyRung: "A folder contains things; its own front pocket opens and holds while hovered (L-39, L-59).",
    holds: true,
    duration: 340,
    animate: animateFolderOpen,
  },
  },

  ...{
  // 55. folder-open (the file inside lifts up out of the open pocket, in front of the back panel)
  "folder-open": {
    rung: 2,
    motionClass: "containers",
    means: "an open folder: the file inside lifts out",
    says: "The open folder holds still while a sheet rises out from behind the front pocket, in front of the back panel, and stays lifted while hovered.",
    whyRung: "An open folder shows its contents: one added sheet in the glyph's own 2u ink emerges from behind the pocket, occluded by flat masks (no tint, no moving pocket).",
    holds: true,
    duration: 360,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const backTab = paths[0];
      const frontPocket = paths[1];
      if (!backTab || !frontPocket) return;
      const pb = frontPocket.getBBox();
      // Sheet stands under the back panel's flat top edge, clear of the tab bump on the left; its
      // sides start below the pocket's top edge so it emerges from inside the folder.
      const x0 = pb.x + pb.width * 0.47;
      const x1 = pb.x + pb.width * 0.84;
      const base = pb.y + 4;
      const restTop = pb.y + 2.5;
      const liftTop = Math.max(4.6, pb.y - 6);

      // The back panel is cut away where the sheet stands in front of it.
      const { id: backMaskId, mask: backMask } = addMask(svg, { x: -2, y: -2, width: 28, height: 28 });
      const backWrap = document.createElementNS(SVG_NS, "g");
      backWrap.dataset.fxPart = "true";
      backWrap.setAttribute("mask", `url(#${backMaskId})`);
      svg.insertBefore(backWrap, backTab);
      backWrap.appendChild(backTab);
      // The back panel disappears exactly behind the sheet's own filled silhouette (+ its stroke).
      const backCut = addExtra(backMask, "path", { d: "", fill: "black", stroke: "black", "stroke-width": "2", "stroke-linejoin": "round" });

      // The sheet is hidden wherever the front pocket covers it.
      const { id: docMaskId, mask: docMask } = addMask(svg, { x: -2, y: -2, width: 28, height: 28 });
      addExtra(docMask, "path", { d: frontPocket.getAttribute("d") || "", fill: "black", stroke: "black", "stroke-width": "2" });
      const docWrap = document.createElementNS(SVG_NS, "g");
      docWrap.dataset.fxPart = "true";
      docWrap.setAttribute("mask", `url(#${docMaskId})`);
      svg.insertBefore(docWrap, frontPocket);
      const sheet = addExtra(docWrap, "path", { d: "", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" });

      const lift = settle(1, { from: 0, spring: MOTION.paper, within: 340 });
      ctx.morph({
        duration: 360,
        onUpdate(_u, ms) {
          const k = Math.max(0, lift(ms));
          const top = lerp(restTop, liftTop, k);
          const d = `M${f2(x0)} ${f2(base)}V${f2(top + 1.5)}a1.5 1.5 0 0 1 1.5-1.5h${f2(x1 - x0 - 3)}a1.5 1.5 0 0 1 1.5 1.5V${f2(base)}`;
          sheet.setAttribute("d", d);
          backCut.setAttribute("d", k > 0.001 ? `${d}Z` : "");
        },
      });
    },
  },
  },

  ...{
  // 66. home (Instagram-voice active tab: outline → solid house rising from the floor, door stays an open counter)
  home: solidFillStory({
    motionClass: "containers",
    means: "a house: you arrive home",
    says: "The house outline holds while solid ink rises from the floor to the roof peak, leaving the doorway open, and stays active while hovered.",
    whyRung: "The home tab's active state is the story: a full-ink evenodd copy of the glyph's own path rises behind the untouched outline, so the door subpath stays a clean counter.",
    reveal: "rise",
    fillRule: "evenodd",
    duration: 360,
    arrive: 320,
    spring: MOTION.lid,
  }),
  },

  ...{
  // 71. layers (coupled 2-body diagonal separation along the mirrored z-stack axis)
  layers: {
    rung: 1,
    motionClass: "containers",
    means: "overlapping layers: front and back sheets separate in depth",
    says: "The front sheet glides down-left while the back layer counter-glides up-right 40 ms later, pausing apart before closing.",
    whyRung: "Two-body coupled separation reads immediately as depth between overlapping layers (L-52, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const front = wrapPart(c.children[0], [15, 15]);
      const back = wrapPart(c.children[1], [9, 9]);
      ctx.track(
        front,
        {
          // Local axes are mirrored (translate(24 0) scale(-1 1)): +x local = left on screen.
          x: lunge(0.85, { anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }),
          y: lunge(0.85, { anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }),
        },
        780
      );
      ctx.track(
        back,
        {
          x: lunge(-0.8, { at: 40, anticipate: 0, out: 180, hold: 150, ease: "out", spring: SPRINGS.home }),
          y: lunge(-0.8, { at: 40, anticipate: 0, out: 180, hold: 150, ease: "out", spring: SPRINGS.home }),
        },
        780
      );
    },
  },
  },

  ...{
  // 72. layers-3 (3 stacked isometric diamonds fan apart vertically with Ma beat and cascade back)
  "layers-3": {
    rung: 1,
    motionClass: "containers",
    means: "three stacked layers: they fan apart vertically",
    says: "The bottom layer anchors while the middle and top diamonds lift sequentially, breathe apart, and stack back down.",
    whyRung: "Staggered vertical fanning shows 3-tier hierarchy directly (L-52, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const [top, mid] = explodePath(svg.querySelector("path"));
      ctx.track(
        wrapPart(mid, [12, 16]),
        { y: lunge(-0.75, { at: 0, anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }) },
        820
      );
      ctx.track(
        wrapPart(top, [12, 9]),
        // -1.5 keeps the top apex ink inside the viewBox on the centred b10 glyph (apex ink at y1.7)
        { y: lunge(-1.5, { at: 50, anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }) },
        820
      );
    },
  },
  },

  ...{
  // 73. layout-template (sidebar divider glides right to adjust pane width, zero wind-up)
  "layout-template": {
    rung: 1,
    motionClass: "containers",
    means: "a page layout: its sidebar pane adjusts width",
    says: "The frame holds while the sidebar divider glides right and the header rule drops a little 45 ms later, pausing at the new layout before both spring home.",
    whyRung: "Changing a template moves its own rules: the divider drives, the header answers, and the divider's top end stays welded to it in every frame.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const parts = explodePath(svg.querySelector("path"));
      const header = parts.find((el) => el.getBBox().height < 0.01);
      const divider = parts.find((el) => el.getBBox().width < 0.01);
      if (!header || !divider) return;
      const [h, v] = [header.getBBox(), divider.getBBox()];
      const rest = [header.getAttribute("d"), divider.getAttribute("d")];
      const slide = lunge(3.6, { anticipate: 0, out: 230, hold: 140, ease: "inOut", spring: SPRINGS.home });
      const drop = lunge(1.6, { at: 45, anticipate: 0, out: 210, hold: 120, ease: "inOut", spring: SPRINGS.home });
      ctx.morph({
        duration: 760,
        onUpdate(_u, ms) {
          const [x, y] = [v.x + slide(ms), h.y + drop(ms)];
          const still = ms === 0 || ms >= 740;
          header.setAttribute("d", still ? rest[0] : `M${h.x} ${f2(y)}H${h.x + h.width}`);
          divider.setAttribute("d", still ? rest[1] : `M${f2(x)} ${f2(y)}V${v.y + v.height}`);
        },
      });
    },
  },
  },

  ...{
  // 79. lock (shackle pops up & pivots clockwise +18° around right socket, right leg masked inside body!)
  lock: {
    rung: 1,
    motionClass: "containers",
    means: "a padlock: its shackle pops open on its right hinge",
    says: "The lock body holds while the shackle pops up and swings open clockwise on its seated right leg, staying unlocked while hovered.",
    whyRung: "Masking an extended right leg inside the body keeps the hinge seated as the left leg pops cleanly free (L-39, L-59).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const shacklePath = svg.querySelector("path");
      if (!shacklePath) return;

      // Extend the right leg 3u down into the body (from the glyph's own shackle) and hide the
      // submerged part with a mask cut along the body's top edge.
      const body = svg.querySelector("rect");
      const bb = body ? body.getBBox() : { x: 4, y: 10, width: 16, height: 11 };
      const L = shacklePath.getTotalLength();
      const foot = shacklePath.getPointAtLength(L);
      shacklePath.setAttribute("d", `${shacklePath.getAttribute("d")}v3`);
      const { id: maskId, mask } = addMask(svg, { x: -4, y: -8, width: 32, height: 32 });
      addExtra(mask, "rect", { x: bb.x - 1, y: bb.y + 0.4, width: bb.width + 2, height: bb.height + 1.6, fill: "black" });

      const maskHost = document.createElementNS(SVG_NS, "g");
      maskHost.dataset.fxPart = "true";
      maskHost.setAttribute("mask", `url(#${maskId})`);
      shacklePath.parentNode.insertBefore(maskHost, shacklePath);
      maskHost.appendChild(shacklePath);

      const shackle = wrapPart(shacklePath, [foot.x, foot.y]);
      // Authentic padlock mechanics: axial vertical unlock release leads first (0ms),
      // then the shackle swings open clockwise 10° on its right socket 65ms later (painted ink stays inside 0..24, P1.5)
      ctx.track(
        shackle,
        {
          // -0.3u lift then a 16° swing: the free leg clears the body while the crown cap stays inside
          // the viewBox (crown ink starts at y1.5; -0.6u put it 0.22u outside)
          y: go(-0.3, { at: 0, dur: 220, ease: "spring", spring: MOTION.detent }),
          rotate: go(16, { at: 65, dur: 315, ease: "spring", spring: MOTION.lid }),
        },
        380
      );
    },
  },
  },

  ...{
  // 81. mail (envelope V-flap hinges cleanly open upward as top rim hands off to open lip — holds on hover)
  mail: {
    rung: 1,
    motionClass: "containers",
    means: "an envelope: its flap hinges open upward",
    says: "The envelope body holds while the V-flap flips upward around its hinge line and the rounded top edge flattens into the lip of the open mouth, which stays open while hovered.",
    whyRung: "Opening the envelope flap uses its own path cleanly on its real hinge (L-39, L-59).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const flap = c.children[0];
      const rect = c.children[1];
      if (!flap || !rect) return;
      rect.style.opacity = "0";

      addExtra(c, "path", {
        d: "M2 7V17a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V7",
        fill: "none",
        stroke: "currentColor",
      });
      const topCap = addExtra(c, "path", {
        d: "M2 7a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3",
        fill: "none",
        stroke: "currentColor",
      });
      c.appendChild(flap);

      const easeOpen = keys([[0, 0], [270, 1]], "inOut");
      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = Math.max(0, easeOpen(ms));
          // Flap = the glyph's own V (2.5,7.5)→(10.8,13)→curve→(13.2,13)→(21.5,7.5), flipped up about
          // its hinge line; its little curve flips with it. Rest geometry is exact at k = 0.
          const vy = lerp(13, 1.6, k);
          const bend = 0.7 * (1 - 2 * k);
          flap.setAttribute(
            "d",
            `M2.5 7.5 L10.8 ${vy.toFixed(2)} c1 ${bend.toFixed(2)} 1.4 ${bend.toFixed(2)} 2.4 0 L21.5 7.5`
          );
          // The rounded top edge sinks to the hinge line and flattens into the open mouth's lip: one stroke, no swap.
          const r = 3 * (1 - Math.min(1, k));
          topCap.setAttribute("d", r > 0.01 ? `M2 7a${f2(r)} ${f2(r)} 0 0 1 ${f2(r)} ${f2(-r)}H${f2(22 - r)}a${f2(r)} ${f2(r)} 0 0 1 ${f2(r)} ${f2(r)}` : "M2 7H22");
        },
      });
    },
  },
  },

  ...{
  // 82. map (exact-coordinate 3-panel paper accordion fold & unfold with Ma beat)
  map: {
    rung: 1,
    motionClass: "containers",
    means: "a folded map: its three panels accordion along both creases",
    says: "All three map panels fold inward in proportion along their vertical creases, pause folded, and unfold flat to exact rest.",
    whyRung: "Exact absolute-coordinate folding keeps every corner arc tangent and both creases welded (L-33, L-59, L-61).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const outline = c.children[0];
      const creaseR = c.children[1];
      const creaseL = c.children[2];
      if (!outline || !creaseR || !creaseL) return;

      const foldTrack = breathe(1, { out: 250, hold: 180, back: 310, outEase: "out", backEase: "inOut" });
      ctx.morph({
        duration: 800,
        onUpdate(_, ms) {
          const f = foldTrack(ms);
          // Panels fold toward the middle: creases step inward, outer edges tuck in, and the
          // creases shear in alternating directions (mountain / valley), welded to the outline.
          const cL = 9 + 0.7 * f;
          const cR = 15 - 0.7 * f;
          const xL = 3 + 2.1 * f;
          const xR = 21 - 2.1 * f;
          const dy = 0.55 * f;
          const n = (v) => v.toFixed(2);
          outline.setAttribute(
            "d",
            `M${n(cL)} ${n(4 - dy)}L${n(xL + 0.6)} ${n(6.2 + dy)}c-.4.2-.6.5-.6.9V${n(19.4 + dy)}c0 .7.7 1.2 1.4.9L${n(cL)} ${n(18.5 - dy)}L${n(cR)} ${n(21 + dy)}L${n(xR - 0.6)} ${n(18.8 - dy)}c.4-.2.6-.5.6-.9V${n(5.6 - dy)}c0-.7-.7-1.2-1.4-.9L${n(cR)} ${n(6.5 + dy)}Z`
          );
          creaseR.setAttribute("d", `M${n(cR)} ${n(6.5 + dy)}V${n(21 + dy)}`);
          creaseL.setAttribute("d", `M${n(cL)} ${n(4 - dy)}V${n(18.5 - dy)}`);
        },
      });
    },
  },
  },

  ...{
  // 84. menu (3 bars open into a tiered navigation drawer hierarchy and hold open on hover)
  menu: {
    rung: 1,
    motionClass: "containers",
    means: "a menu icon: a tiered navigation drawer opens",
    says: "The three bars glide slightly right and tier into a staggered menu-list hierarchy, staying open while hovered.",
    whyRung: "Opening into a left-aligned tiered list distinguishes a real menu drawer from a generic row wave (L-39, L-62).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const bars = explodePath(svg.querySelector("path"));
      if (bars.length < 3) return;
      const ys = [6, 12, 18];
      const targetLen = [16, 10.5, 13.5];
      const delays = [0, 35, 70];
      const tracks = delays.map((at) => settle(1, { from: 0, at, spring: SPRINGS.firm, within: 260 }));

      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          for (let i = 0; i < 3; i++) {
            const k = Math.max(0, tracks[i](ms));
            const x1 = lerp(4, 5.4, k);
            const len = lerp(16, targetLen[i], k);
            bars[i].setAttribute("d", `M${x1.toFixed(2)} ${ys[i]}h${len.toFixed(2)}`);
          }
        },
      });
    },
  },
  },

  ...{
  // 94. panel-left (previews its own open state: the left pane fills solid to the divider — holds on hover)
  "panel-left": {
    rung: 2,
    motionClass: "containers",
    means: "a left side panel: its pane opens",
    says: "The window and divider hold while the left pane fills solid from the outer edge to the divider — the panel-left-open state — and stays open while hovered.",
    whyRung: "The hover previews the panel's own open state (the solid pane of panel-left-open) in full flat ink, instead of a grey tonal sweep.",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const frame = svg.querySelector("rect");
      const divider = svg.querySelector("path");
      if (!frame || !divider) return;
      const fb = frame.getBBox();
      const dx = divider.getBBox().x;
      const clipId = addClipRect(svg, fb.x, fb.y, fb.width, fb.height, Number(frame.getAttribute("rx")) || 2);
      const pane = addExtra(svg, "rect", {
        x: fb.x,
        y: fb.y,
        width: 0,
        height: fb.height,
        fill: "currentColor",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      svg.insertBefore(pane, frame);
      const full = dx - fb.x;
      const k = settle(1, { from: 0, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          const w = full * Math.max(0, Math.min(1, k(ms)));
          pane.setAttribute("width", w.toFixed(2));
        },
      });
    },
  },
  },

  ...{
  // 95. panel-left-open (filled left pane and divider tuck smoothly inward toward collapse — holds)
  "panel-left-open": {
    rung: 1,
    motionClass: "containers",
    means: "an open left panel: it tucks inward toward collapse",
    says: "The filled left pane and its divider glide smoothly inward toward the edge on hover and restore on leave.",
    whyRung: "Exact opposite action of panel-left (L-47, L-60).",
    holds: true,
    duration: 320,
    animate(svg, ctx) {
      const divider = svg.querySelector("path");
      const rects = [...svg.querySelectorAll("rect")];
      const fillRect = rects[1];
      if (!divider || !fillRect) return;
      const easeClose = settle(1, { from: 0, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 320,
        onUpdate(_, ms) {
          const k = Math.max(0, easeClose(ms));
          const x = lerp(9, 5.6, k);
          divider.setAttribute("d", `M${x.toFixed(2)} 3v18`);
          fillRect.setAttribute("width", (x - 3).toFixed(2));
        },
      });
    },
  },
  },

  ...{
  // 96. panel-right (mirror of panel-left)
  "panel-right": {
    rung: 2,
    motionClass: "containers",
    means: "a right side panel: its pane opens",
    says: "The window and divider hold while the right pane fills solid from the outer edge to the divider — the panel-right-open state — and stays open while hovered.",
    whyRung: "Mirror of panel-left: the hover previews the panel's own open state in full flat ink, instead of a grey tonal sweep.",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const frame = svg.querySelector("rect");
      const divider = svg.querySelector("path");
      if (!frame || !divider) return;
      const fb = frame.getBBox();
      const dx = divider.getBBox().x;
      const clipId = addClipRect(svg, fb.x, fb.y, fb.width, fb.height, Number(frame.getAttribute("rx")) || 2);
      const pane = addExtra(svg, "rect", {
        x: fb.x + fb.width,
        y: fb.y,
        width: 0,
        height: fb.height,
        fill: "currentColor",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      svg.insertBefore(pane, frame);
      const full = fb.x + fb.width - dx;
      const k = settle(1, { from: 0, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          const w = full * Math.max(0, Math.min(1, k(ms)));
          pane.setAttribute("width", w.toFixed(2));
          pane.setAttribute("x", (fb.x + fb.width - w).toFixed(2));
        },
      });
    },
  },
  },

  ...{
  // 97. panel-right-open (mirror of panel-left-open)
  "panel-right-open": {
    rung: 1,
    motionClass: "containers",
    means: "an open right panel: it tucks outward toward collapse",
    says: "The filled right pane and its divider glide smoothly outward toward the edge on hover and restore on leave.",
    whyRung: "Mirror twin of panel-left-open (L-47, L-60).",
    holds: true,
    duration: 320,
    animate(svg, ctx) {
      const divider = svg.querySelector("path");
      const rects = [...svg.querySelectorAll("rect")];
      const fillRect = rects[1];
      if (!divider || !fillRect) return;
      const easeClose = settle(1, { from: 0, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 320,
        onUpdate(_, ms) {
          const k = Math.max(0, easeClose(ms));
          const x = lerp(15, 18.4, k);
          divider.setAttribute("d", `M${x.toFixed(2)} 3v18`);
          fillRect.setAttribute("x", x.toFixed(2));
          fillRect.setAttribute("width", (21 - x).toFixed(2));
        },
      });
    },
  },
  },

  ...{
  // 98. panel-top-open (chevron leads, divider pulls the header open — holds)
  "panel-top-open": {
    rung: 2,
    motionClass: "containers",
    means: "a top drawer panel: its header pulls open downward",
    says: "The chevron leads downward and the top divider follows 30 ms later, pulling the header open; it stays open while hovered.",
    whyRung: "Both the panel divider and its guiding chevron act together to open the top drawer (L-39, L-47, L-52).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const frame = c.children[0];
      const divider = c.children[1];
      const chev = c.children[2];
      if (!frame || !divider || !chev) return;

      // The divider carries the pull (no grey drawer shade): chevron leads 0.8u, divider follows 30 ms
      // later by 1.8u, leaving 1.5u of white between divider and chevron.
      const chevWrap = wrapPart(chev, [12, 15.5]);
      ctx.track(chevWrap, { y: go(0.8, { dur: 280, ease: "spring", spring: SPRINGS.firm }) }, 360);
      const y0 = divider.getBBox().y;
      const easeBar = settle(1, { from: 0, at: 30, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = Math.max(0, easeBar(ms));
          divider.setAttribute("d", `M3 ${lerp(y0, y0 + 1.8, k).toFixed(2)}h18`);
        },
      });
    },
  },
  },

  ...{
  // 117. rows-3 (3 rows expand vertical spacing symmetrically around center with Ma beat)
  "rows-3": {
    rung: 1,
    motionClass: "containers",
    means: "three stacked rows: rows open vertical spacing",
    says: "The center row anchors while top and bottom rows fan apart vertically, breathe open, and spring back cleanly.",
    whyRung: "Symmetric vertical spacing clearly separates rows-3 from menu's horizontal drawer (L-47, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const [top, , bot] = explodePath(svg.querySelector("path"));
      ctx.track(
        wrapPart(top, [12, 5]),
        { y: lunge(-2.0, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home }) },
        780
      );
      ctx.track(
        wrapPart(bot, [12, 19]),
        { y: lunge(2.0, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home }) },
        780
      );
    },
  },
  },

  ...{
  // 131. spacing-gap (bars, arrowheads, AND center shaft expand seamlessly together!)
  "spacing-gap": {
    rung: 1,
    motionClass: "containers",
    means: "a spacing token: two surfaces separate as the gap stretches",
    says: "Both rails and arrowheads push outward while the centre shaft stretches between them, pause open, and spring back.",
    whyRung: "Stretching the shaft in sync with the arrowheads and rails keeps the gauge intact at constant stroke weight.",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const [shaft, topHead, botHead, rails] = [...svg.querySelectorAll("path")];
      if (!shaft || !topHead || !botHead || !rails) return;
      // Rails at y4/y20 (ink 3..21): 1.6u keeps them 1.4u inside the viewBox.
      const gap = lunge(1.6, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 800,
        onUpdate(_, ms) {
          const d = gap(ms);
          shaft.setAttribute("d", `M12 ${f2(8 - d)}v${f2(8 + 2 * d)}`);
          const up = Math.abs(d) < 1e-3 ? "" : `translate(0px, ${f2(-d)}px)`;
          const down = Math.abs(d) < 1e-3 ? "" : `translate(0px, ${f2(d)}px)`;
          topHead.style.transform = up;
          botHead.style.transform = down;
          rails.setAttribute("d", `M3 ${f2(4 - d)}h18M3 ${f2(20 + d)}h18`);
        },
      });
    },
  },
  },

  ...{
  // 143. trash-2 (lid hinges open -24° on exact left bin rim [5, 6], holds while hovered)
  "trash-2": {
    rung: 1,
    motionClass: "containers",
    means: "a trash bin: its lid hinges open",
    says: "The bin dips as if its pedal were pressed and the lid swings open 11 degrees on its left hinge 40 ms later, staying open while hovered.",
    whyRung: "Pivoting directly on the left rim keeps the lid physically hinged to the body (L-39).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const lidParts = [...svg.querySelectorAll('[data-trash-part="lid"]')];
      const all = [...svg.querySelectorAll("[data-trash-part]")];
      if (!lidParts.length) return;
      // Hinge = left end of the lid line, read from the glyph.
      const lb = lidParts[0].getBBox();
      const hx = lb.x + 2;
      const hy = lb.y + lb.height / 2;
      // Two beats: the bin dips 1u (a pedal press) and the lid swings open on its left hinge 40 ms later.
      // The dip buys the handle the room it needs: at -11° its cap stays inside the viewBox.
      const can = wrapPart(all, [12, 12]);
      const lid = wrapPart(lidParts, [hx, hy]);
      ctx.track(can, { y: go(1, { dur: 200, ease: "spring", spring: MOTION.detent }) }, 340);
      ctx.track(lid, { rotate: hinge(-11, { at: 40, dur: 290, spring: MOTION.lid }) }, 340);
      // The body's right wall top drops 0.9u along the wall as the lid swings, so the open lip keeps
      // ~1.5u of white at 16 px (like archive).
      const bodyEl = svg.querySelector('[data-trash-part="body"]');
      const bodyD = bodyEl ? bodyEl.getAttribute("d") || "" : "";
      const end = bodyD.match(/L\s*([\d.]+)[\s,]+([\d.]+)\s*$/);
      if (end) {
        const [ex, ey] = [Number(end[1]), Number(end[2])];
        const open = hinge(1, { at: 40, dur: 290, spring: MOTION.lid });
        ctx.morph({
          duration: 340,
          onUpdate(_u, ms) {
            const k = Math.max(0, open(ms));
            bodyEl.setAttribute("d", k > 0 ? bodyD.replace(/L\s*[\d.]+[\s,]+[\d.]+\s*$/, `L${(ex - 0.08 * k).toFixed(2)} ${(ey + 0.9 * k).toFixed(2)}`) : bodyD);
          },
        });
      }
    },
  },
  },

  ...{
  // 150. viewport-resize (coupled 2-body: stretching double-arrow drives viewport frame wider!)
  "viewport-resize": {
    rung: 1,
    motionClass: "containers",
    means: "a viewport resize control: arrows push the frame wider",
    says: "The double-headed arrow stretches outward first, physically pushing the viewport walls wider before pausing and springing back.",
    whyRung: "Driver-then-driven coupling shows the arrows genuinely resizing the viewport at constant stroke weight (L-33, L-52, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const frame = svg.querySelector("rect");
      const paths = [...svg.querySelectorAll("path")];
      const shaft = paths[0];
      const leftHead = paths[1];
      const rightHead = paths[2];
      if (!frame || !shaft || !leftHead || !rightHead) return;

      const arrowTrack = lunge(2.0, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home });
      const frameTrack = lunge(1.8, { at: 35, anticipate: 0, out: 190, hold: 160, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 820,
        onUpdate(_, ms) {
          const da = arrowTrack(ms);
          const df = frameTrack(ms);
          shaft.setAttribute("d", `M${(7 - da).toFixed(2)} 12H${(17 + da).toFixed(2)}`);
          leftHead.setAttribute("d", `M${(9.1 - da).toFixed(2)} 9.9 ${(7 - da).toFixed(2)} 12 ${(9.1 - da).toFixed(2)} 14.1`);
          rightHead.setAttribute("d", `M${(14.9 + da).toFixed(2)} 9.9 ${(17 + da).toFixed(2)} 12 ${(14.9 + da).toFixed(2)} 14.1`);
          frame.setAttribute("x", (3 - df).toFixed(2));
          frame.setAttribute("width", (18 + 2 * df).toFixed(2));
        },
      });
    },
  },
  },

  ...{
  // 153. workspace-folder (sibling of folder — pure-flat mask-occluded open pocket with exact 2px stroke)
  "workspace-folder": {
    rung: 1,
    motionClass: "containers",
    means: "a workspace folder: its front pocket opens",
    says: "The back tab holds while the front pocket unfolds forward with flat mask occlusion and stays open while hovered.",
    whyRung: "Matches folder sibling with exact 2px stroke weight and held open pose (L-39, L-47).",
    holds: true,
    duration: 340,
    animate: animateFolderOpen,
  },
  },

  ...{
  // 164. shared-space (vb 174 162 910 910: embracing brackets open cleanly around center dot [629, 624] and hold)
  "shared-space": {
    rung: 1,
    motionClass: "containers",
    means: "a shared space mark: brackets open wide around the center",
    says: "The center dot anchors while left and right brackets glide outward and tilt open symmetrically, staying open while hovered.",
    whyRung: "Opening both brackets around the true center dot directly expresses a welcoming shared container (L-39, L-59).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const [rightBracket, leftBracket] = explodePath(svg.querySelector("path"));
      const rPart = wrapPart(rightBracket, [629, 624]);
      const lPart = wrapPart(leftBracket, [629, 624]);
      ctx.track(
        lPart,
        {
          x: go(-40, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
          rotate: go(-1.5, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
        },
        360
      );
      ctx.track(
        rPart,
        {
          x: go(40, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
          rotate: go(1.5, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
        },
        360
      );
    },
  },
  },

  ...{
  // 171. source-wiki (sibling of book-open, self-contained pure-flat mask-occluded page flip)
  "source-wiki": {
    rung: 1,
    motionClass: "containers",
    means: "a wiki book source: a page flips across the spine",
    says: "A page lifts off the right stack, pauses upright over the spine with flat mask occlusion, and lands flush on the left.",
    whyRung: "Matches book-open sibling with its own 1.8px stroke weight (L-47, L-56, L-59).",
    holds: false,
    duration: 820,
    animate: animateBookPageFlip,
  },
  },

  ...{
  // 173. system-appearance (20x20 monitor: pure-flat high-contrast half-screen Light/Dark split sweeps in and holds)
  "system-appearance": {
    rung: 2,
    motionClass: "containers",
    means: "a system appearance monitor: light and dark halves split the display",
    says: "A crisp solid flat ink curtain sweeps halfway across the clipped monitor screen to form a high-contrast light/dark split while hovered.",
    whyRung: "A pure-flat solid half-screen split unmistakably reads as system light/dark appearance at 20px (L-39, L-59, L-60).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const screen = svg.querySelector("rect");
      if (!screen) return;
      const clipId = addClipRect(svg, 2.5, 4, 15, 10, 2);
      const shade = addExtra(svg, "rect", {
        x: "17.5",
        y: "4",
        width: "8",
        height: "10",
        fill: "currentColor",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      svg.insertBefore(shade, screen);

      const easeSplit = settle(1, { from: 0, spring: SPRINGS.firm, within: 360 });
      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = Math.max(0, easeSplit(ms));
          shade.setAttribute("x", lerp(17.5, 10.0, k).toFixed(2));
        },
      });
    },
  },
  },
};
