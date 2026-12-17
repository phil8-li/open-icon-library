/** Open Icon Library stories — category: containers (30 icons). */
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
  swing,
  wrapPart,
  wrapWhole,
} from "../story-builders.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Shared pure-flat `<mask>`-occluded page flip for `book-open` and `source-wiki` (L-56, L-59, L-61). */
function animateBookPageFlip(svg, ctx) {
  const sw = svg.getAttribute("stroke-width") || "2";
  const kids = [...svg.children].filter((el) => el.tagName.toLowerCase() !== "defs");
  if (!kids.length) return;

  // Mask underlying pages behind the turning leaf cleanly in pure flat ink (transparent on any theme surface)
  const { id: maskId, mask } = addMask(svg, { x: -4, y: -6, width: 32, height: 32 });
  const baseGroup = document.createElementNS(SVG_NS, "g");
  baseGroup.dataset.fxPart = "true";
  baseGroup.setAttribute("mask", `url(#${maskId})`);
  svg.insertBefore(baseGroup, kids[0]);
  for (const el of kids) baseGroup.appendChild(el);

  const occluder = addExtra(mask, "path", {
    d: "M12 7 Q17.5 3.2 22 3 V18 Q17.5 18.2 12 21 Z",
    fill: "black",
    stroke: "black",
    "stroke-width": "1",
    opacity: "0",
  });

  const page = addExtra(svg, "path", {
    d: "M12 7 Q17.5 3.2 22 3 V18 Q17.5 18.2 12 21 Z",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": sw,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    opacity: "0",
  });

  ctx.morph({
    duration: 800,
    onUpdate(u) {
      // Gentle Ma pause near the upright page crest (p = 0.5) before settling flush onto the left page
      const base = EASES.inOut(u);
      const p = base + 0.07 * Math.sin(2 * Math.PI * base);
      const cos = Math.cos(Math.PI * p); // +1 on right -> 0 upright -> -1 on left
      const sin = Math.sin(Math.PI * p); // 0 -> 1 -> 0
      const outerX = 12 + 10 * cos;
      const ctrlX = 12 + 5.5 * cos;
      const lift = -2.6 * sin;
      const topY = 3 + lift;
      const botY = 18 + lift * 0.6;
      const d = `M12 7 Q${ctrlX.toFixed(2)} ${(3.2 + lift * 0.9).toFixed(2)} ${outerX.toFixed(2)} ${topY.toFixed(2)} V${botY.toFixed(2)} Q${ctrlX.toFixed(2)} ${(18.2 + lift * 0.55).toFixed(2)} 12 21 Z`;
      page.setAttribute("d", d);
      occluder.setAttribute("d", d);
      const vis = u < 0.08 ? u / 0.08 : u > 0.9 ? Math.max(0, (1 - u) / 0.1) : 1;
      page.style.opacity = vis.toFixed(3);
      occluder.style.opacity = vis.toFixed(3);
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
  // 2. archive (lid + body + handle)
  archive: {
    rung: 1,
    motionClass: "containers",
    means: "an archive box: its lid hinges open",
    says: "The box body holds steady while the lid lifts and hinges open 17 degrees on its left rim, staying open while hovered.",
    whyRung: "A container opens clearly using its own lid part on a real hinge (L-37, L-39).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const lid = wrapPart(c.children[0], [4, 8]);
      // Anchored strictly on left rim hinge; -10° keeps painted lid ink cleanly inside 0..24 bounds (P1.5)
      ctx.track(
        lid,
        {
          rotate: hinge(-10, { dur: 320, spring: MOTION.lid }),
        },
        360
      );
    },
  },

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

  // 12. bookmark (silk ribbon unfurls downward from the page spine with subtle sway)
  bookmark: {
    rung: 1,
    motionClass: "containers",
    means: "a bookmark: a ribbon unfurls downward into the page",
    says: "The ribbon extends smoothly downward from its top edge with a gentle silk sway, breathes tucked in, and springs home.",
    whyRung: "Morphing the ribbon's own length along its axis keeps stroke weight exact while acting like real cloth (L-33, L-59).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const g = wrapPart(path, [12, 3.5]);
      const dropTrack = lunge(2.5, { anticipate: 0, out: 200, hold: 160, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 780,
        onUpdate(_, ms) {
          const dy = dropTrack(ms);
          const topDy = dy * 0.2;
          const leg = 15 + dy - topDy;
          path.setAttribute(
            "d",
            `M17 ${(3 + topDy).toFixed(2)}a2 2 0 0 1 2 2v${leg.toFixed(2)}a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 ${(20 + dy).toFixed(2)}V${(5 + topDy).toFixed(2)}a2 2 0 0 1 2-2z`
          );
        },
      });
      ctx.track(
        g,
        { rotate: swing({ peak: 3.5, period: 300, decay: 0.42, cycles: 2, at: 70 }) },
        780
      );
    },
  },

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

  // 38. copy (front duplicate sheet peels cleanly off the back original)
  copy: {
    rung: 1,
    motionClass: "containers",
    means: "copy sheets: a duplicate peels off the stack",
    says: "The original back sheet holds steady while the front sheet peels up-right with a crisp paper tilt, pauses apart, and settles back.",
    whyRung: "Peeling the front sheet off the anchored back sheet unmistakably reads as duplication (L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const front = wrapPart([c.children[0], c.children[1]], [14, 11]);
      // Curved peel arc with slight lagged angular settle so the duplicate sheet genuinely lifts like paper
      const peel = arcLunge([2.1, -2.1], { bend: 0.55, out: 190, hold: 165, ease: "out", spring: MOTION.paper });
      ctx.track(
        front,
        {
          x: peel.x,
          y: peel.y,
          rotate: lunge(5.2, { at: 35, anticipate: 0, out: 195, hold: 155, ease: "out", spring: MOTION.paper }),
        },
        780
      );
    },
  },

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

  // 55. folder-open (bottom-anchored pocket tilts wider while a flat document peeks out between back tab & pocket)
  "folder-open": {
    rung: 2,
    motionClass: "containers",
    means: "an open folder: its pocket widens to reveal a file inside",
    says: "Anchored at the bottom hinge, the front pocket tilts wider while a flat document sheet rises cleanly between the back tab and pocket.",
    whyRung: "Layered flat mask occlusion reveals contents inside the open pocket without detaching corners (L-39, L-59).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const backTab = paths[1];
      const frontPocket = paths[2];
      if (!backTab || !frontPocket) return;

      // Mask back tab behind the rising document card
      const { id: backMaskId, mask: backMask } = addMask(svg, { x: -2, y: -2, width: 28, height: 28 });
      const backWrap = document.createElementNS(SVG_NS, "g");
      backWrap.dataset.fxPart = "true";
      backWrap.setAttribute("mask", `url(#${backMaskId})`);
      svg.insertBefore(backWrap, backTab);
      backWrap.appendChild(backTab);

      const backCutout = addExtra(backMask, "rect", {
        x: "6.4",
        y: "10.6",
        width: "11.2",
        height: "6",
        rx: "1.2",
        fill: "black",
        opacity: "0",
      });

      // Mask rising document card behind the front pocket interior
      const { id: docMaskId, mask: docMask } = addMask(svg, { x: -2, y: -2, width: 28, height: 28 });
      const docWrap = document.createElementNS(SVG_NS, "g");
      docWrap.dataset.fxPart = "true";
      docWrap.setAttribute("mask", `url(#${docMaskId})`);
      svg.insertBefore(docWrap, frontPocket);

      const pocketCutout = addExtra(docMask, "path", {
        d: frontPocket.getAttribute("d") || "",
        fill: "black",
        stroke: "black",
        "stroke-width": "1.6",
      });

      const docCard = addExtra(docWrap, "path", {
        d: "M7.2 14 V10.6 a1.2 1.2 0 0 1 1.2-1.2 h7.2 a1.2 1.2 0 0 1 1.2 1.2 V14",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });

      const easeOpen = settle(1, { from: 0, spring: SPRINGS.firm, within: 360 });

      ctx.morph({
        duration: 360,
        onUpdate(u, ms) {
          const k = Math.max(0, easeOpen(ms));
          const pD = `M${lerp(6, 5.7, k).toFixed(2)} ${lerp(13.889, 14.8, k).toFixed(2)} L${lerp(7.5, 7.1, k).toFixed(2)} ${lerp(10.989, 12.3, k).toFixed(2)} A2 2 0 0 1 ${lerp(9.29, 8.95, k).toFixed(2)} ${lerp(9.889, 11.2, k).toFixed(2)} L20 ${lerp(9.889, 11.2, k).toFixed(2)} A2 2 0 0 1 21.94 ${lerp(12.389, 13.7, k).toFixed(2)} L20.4 18.389 A2 2 0 0 1 18.46 19.889 H4 A2 2 0 0 1 2 17.889 Z`;
          frontPocket.setAttribute("d", pD);
          pocketCutout.setAttribute("d", pD);

          const topY = lerp(10.2, 5.4, k);
          docCard.setAttribute(
            "d",
            `M7.2 14 V${(topY + 1.2).toFixed(2)} a1.2 1.2 0 0 1 1.2-1.2 h7.2 a1.2 1.2 0 0 1 1.2 1.2 V14`
          );
          backCutout.setAttribute("y", (topY - 0.5).toFixed(2));
          backCutout.setAttribute("height", (14 - topY).toFixed(2));

          const vis = u < 0.1 ? u / 0.1 : 1;
          docCard.style.opacity = vis.toFixed(3);
          backCutout.style.opacity = vis.toFixed(3);
        },
      });
    },
  },

  // 66. home (door leaf swings welcomingly inward on its left jamb and holds open while hovered)
  home: {
    rung: 1,
    motionClass: "containers",
    means: "a house: its front door swings open",
    says: "The roof and walls hold steady while the door leaf swings inward on its left jamb and stays open while hovered.",
    whyRung: "Opening the door on its hinge is the iconic home container state (L-13, L-39).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const leaf = addExtra(svg, "path", {
        d: "M9 21V12.2H15V21Z",
        fill: "currentColor",
        "fill-opacity": "0",
        stroke: "currentColor",
        "stroke-width": "1.75",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      const easeOpen = settle(1, { from: 0, spring: SPRINGS.firm, within: 380 });
      ctx.morph({
        duration: 380,
        onUpdate(u, ms) {
          const open = Math.max(0, easeOpen(ms));
          const rx = lerp(15, 11.5, open);
          const topR = lerp(12.2, 13.6, open);
          const botR = lerp(21, 19.6, open);
          leaf.setAttribute("d", `M9 21V12.2L${rx.toFixed(2)} ${topR.toFixed(2)}V${botR.toFixed(2)}Z`);
          leaf.setAttribute("fill-opacity", (0.22 * open).toFixed(3));
          leaf.style.opacity = u < 0.08 ? (u / 0.08).toFixed(3) : "1";
        },
      });
    },
  },

  // 71. layers (coupled 2-body diagonal separation along the mirrored z-stack axis)
  layers: {
    rung: 1,
    motionClass: "containers",
    means: "overlapping layers: front and back sheets separate in depth",
    says: "The front sheet glides down-right while the back layer counter-glides up-left on a coupled spring, pausing apart before closing.",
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
          x: lunge(2.0, { anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }),
          y: lunge(2.0, { anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }),
        },
        780
      );
      ctx.track(
        back,
        {
          x: lunge(-1.1, { at: 40, anticipate: 0, out: 180, hold: 150, ease: "out", spring: SPRINGS.home }),
          y: lunge(-1.1, { at: 40, anticipate: 0, out: 180, hold: 150, ease: "out", spring: SPRINGS.home }),
        },
        780
      );
    },
  },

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
        { y: lunge(-1.5, { at: 0, anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }) },
        820
      );
      ctx.track(
        wrapPart(top, [12, 9]),
        { y: lunge(-3.0, { at: 50, anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }) },
        820
      );
    },
  },

  // 73. layout-template (sidebar divider glides right to adjust pane width, zero wind-up)
  "layout-template": {
    rung: 1,
    motionClass: "containers",
    means: "a page layout: its sidebar pane adjusts width",
    says: "The outer frame and header hold while the sidebar divider glides right, pauses at the wider pane, and springs home.",
    whyRung: "Matches columns-2 sibling class along its resize axis (L-47, L-61).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const [, sidebarLine] = explodePath(svg.querySelector("path"));
      const part = wrapPart(sidebarLine, [9, 15]);
      ctx.track(
        part,
        { x: lunge(3.8, { anticipate: 0, out: 200, hold: 180, ease: "out", spring: SPRINGS.home }) },
        800
      );
    },
  },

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

      // Extend right leg into the body and hide the submerged segment with a static body mask
      shacklePath.setAttribute("d", "M7 10V7a5 5 0 0 1 10 0v6");
      const { id: maskId, mask } = addMask(svg, { x: -4, y: -8, width: 32, height: 32 });
      addExtra(mask, "rect", {
        x: "3",
        y: "10.4",
        width: "18",
        height: "11.6",
        rx: "1.5",
        fill: "black",
      });

      const maskHost = document.createElementNS(SVG_NS, "g");
      maskHost.dataset.fxPart = "true";
      maskHost.setAttribute("mask", `url(#${maskId})`);
      shacklePath.parentNode.insertBefore(maskHost, shacklePath);
      maskHost.appendChild(shacklePath);

      const shackle = wrapPart(shacklePath, [17, 10]);
      // Authentic padlock mechanics: axial vertical unlock release leads first (0ms),
      // then the shackle swings open clockwise 10° on its right socket 65ms later (painted ink stays inside 0..24, P1.5)
      ctx.track(
        shackle,
        {
          y: go(-1.0, { at: 0, dur: 220, ease: "spring", spring: MOTION.detent }),
          rotate: go(10, { at: 65, dur: 315, ease: "spring", spring: MOTION.lid }),
        },
        380
      );
    },
  },

  // 81. mail (envelope V-flap hinges cleanly open upward as top rim hands off to open lip — holds on hover)
  mail: {
    rung: 1,
    motionClass: "containers",
    means: "an envelope: its flap hinges open upward",
    says: "The envelope body holds while the V-flap flips upward around its hinge line, revealing the open mouth while hovered.",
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
      const pocketLip = addExtra(c, "path", {
        d: "M2 7H22",
        fill: "none",
        stroke: "currentColor",
        opacity: "0",
      });
      c.appendChild(flap);

      const easeOpen = settle(1, { from: 0, spring: SPRINGS.firm, within: 360 });
      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = Math.max(0, easeOpen(ms));
          const vy = lerp(12.73, 1.35, k);
          const apexY = vy + (1 - 2 * k) * 0.62;
          flap.setAttribute(
            "d",
            `M2 7 L11.0 ${vy.toFixed(2)} Q12 ${apexY.toFixed(2)} 13.0 ${vy.toFixed(2)} L22 7`
          );
          const capOpacity = k < 0.44 ? 1 : k > 0.68 ? 0 : 1 - (k - 0.44) / 0.24;
          topCap.style.opacity = capOpacity.toFixed(3);
          pocketLip.style.opacity = (1 - capOpacity).toFixed(3);
        },
      });
    },
  },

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
          const cL = 9 + 0.7 * f;
          const cR = 15 - 0.7 * f;
          const xL = 3 + 2.1 * f;
          const xR = 21 - 2.1 * f;
          const dy = 0.55 * f;
          const n = (v) => v.toFixed(2);
          outline.setAttribute(
            "d",
            `M${n(cR - 0.894)} ${n(5.553 + dy)}A2 2 0 0 0 ${n(cR + 0.894)} ${n(5.553 + dy)}L${n(xR - 1.447)} ${n(3.723 - dy)}A1 1 0 0 1 ${n(xR)} ${n(4.619 - dy)}V${n(17.383 - dy)}A1 1 0 0 1 ${n(xR - 0.553)} ${n(18.277 - dy)}L${n(cR + 0.894)} ${n(20.554 + dy)}A2 2 0 0 1 ${n(cR - 0.894)} ${n(20.554 + dy)}L${n(cL + 0.894)} ${n(18.448 - dy)}A2 2 0 0 0 ${n(cL - 0.894)} ${n(18.448 - dy)}L${n(xL + 1.447)} ${n(20.278 + dy)}A1 1 0 0 1 ${n(xL)} ${n(19.381 + dy)}V${n(6.618 + dy)}A1 1 0 0 1 ${n(xL + 0.553)} ${n(5.724 + dy)}L${n(cL - 0.894)} ${n(3.447 - dy)}A2 2 0 0 1 ${n(cL + 0.894)} ${n(3.447 - dy)}Z`
          );
          creaseR.setAttribute("d", `M${n(cR)} ${n(5.764 + dy)}v15`);
          creaseL.setAttribute("d", `M${n(cL)} ${n(3.236 - dy)}v15`);
        },
      });
    },
  },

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

  // 94. panel-left (divider slides open while a flat clipped left-pane shade sweeps in — holds on hover)
  "panel-left": {
    rung: 2,
    motionClass: "containers",
    means: "a left side panel: its pane slides open",
    says: "The outer window holds while the left divider glides right and a flat tonal pane sweeps open behind it on hover.",
    whyRung: "Previewing the flat open pane directly links panel-left to its panel-left-open state (L-39, L-60).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const frame = svg.querySelector("rect");
      const divider = svg.querySelector("path");
      if (!frame || !divider) return;

      const clipId = addClipRect(svg, 3, 3, 18, 18, 2);
      const pane = addExtra(svg, "rect", {
        x: "3",
        y: "3",
        width: "6",
        height: "18",
        fill: "currentColor",
        "fill-opacity": "0",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      svg.insertBefore(pane, frame);

      const easeOpen = settle(1, { from: 0, spring: SPRINGS.firm, within: 340 });
      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          const k = Math.max(0, easeOpen(ms));
          const x = lerp(9, 12.2, k);
          divider.setAttribute("d", `M${x.toFixed(2)} 3v18`);
          pane.setAttribute("width", (x - 3).toFixed(2));
          pane.setAttribute("fill-opacity", (0.28 * k).toFixed(3));
        },
      });
    },
  },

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

  // 96. panel-right (mirror of panel-left)
  "panel-right": {
    rung: 2,
    motionClass: "containers",
    means: "a right side panel: its pane slides open",
    says: "The outer window holds while the right divider glides left and a flat tonal pane sweeps open behind it on hover.",
    whyRung: "Mirror twin of panel-left linked to panel-right-open (L-47, L-60).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const frame = svg.querySelector("rect");
      const divider = svg.querySelector("path");
      if (!frame || !divider) return;

      const clipId = addClipRect(svg, 3, 3, 18, 18, 2);
      const pane = addExtra(svg, "rect", {
        x: "15",
        y: "3",
        width: "6",
        height: "18",
        fill: "currentColor",
        "fill-opacity": "0",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      svg.insertBefore(pane, frame);

      const easeOpen = settle(1, { from: 0, spring: SPRINGS.firm, within: 340 });
      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          const k = Math.max(0, easeOpen(ms));
          const x = lerp(15, 11.8, k);
          divider.setAttribute("d", `M${x.toFixed(2)} 3v18`);
          pane.setAttribute("x", x.toFixed(2));
          pane.setAttribute("width", (21 - x).toFixed(2));
          pane.setAttribute("fill-opacity", (0.28 * k).toFixed(3));
        },
      });
    },
  },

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

  // 98. panel-top-open (top drawer actually pulls open downward with flat clipped shade + coupled chevron!)
  "panel-top-open": {
    rung: 2,
    motionClass: "containers",
    means: "a top drawer panel: its header pulls open downward",
    says: "The top divider and flat drawer shade pull smoothly downward while the chevron leads below it, staying open while hovered.",
    whyRung: "Both the panel divider and its guiding chevron act together to open the top drawer (L-39, L-47, L-52).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const frame = c.children[0];
      const divider = c.children[1];
      const chev = c.children[2];
      if (!frame || !divider || !chev) return;

      const clipId = addClipRect(svg, 3, 3, 18, 18, 3);
      const pane = addExtra(c, "rect", {
        x: "3",
        y: "3",
        width: "18",
        height: "6",
        fill: "currentColor",
        "fill-opacity": "0",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      c.insertBefore(pane, frame);

      const chevWrap = wrapPart(chev, [12, 15.5]);
      ctx.track(chevWrap, { y: go(1.8, { dur: 280, ease: "spring", spring: SPRINGS.firm }) }, 360);

      const easeBar = settle(1, { from: 0, at: 30, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 360,
        onUpdate(_, ms) {
          const k = Math.max(0, easeBar(ms));
          const y = lerp(9, 12.2, k);
          divider.setAttribute("d", `M3 ${y.toFixed(2)}h18`);
          pane.setAttribute("height", (y - 3).toFixed(2));
          pane.setAttribute("fill-opacity", (0.24 * k).toFixed(3));
        },
      });
    },
  },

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

  // 131. spacing-gap (bars, arrowheads, AND center shaft expand seamlessly together!)
  "spacing-gap": {
    rung: 1,
    motionClass: "containers",
    means: "a spacing token: two surfaces separate as the gap stretches",
    says: "Both bars and arrowheads push outward while the center shaft stretches seamlessly between them, pausing open before springing back.",
    whyRung: "Stretching the shaft in sync with the arrowheads and bars keeps the gauge 100% intact (L-33, L-59, L-61).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const rects = [...svg.querySelectorAll("rect")];
      const paths = [...svg.querySelectorAll("path")];
      const topBar = rects[0];
      const botBar = rects[1];
      const shaft = paths[0];
      const topHead = paths[1];
      const botHead = paths[2];
      if (!topBar || !botBar || !shaft || !topHead || !botHead) return;

      const gapTrack = lunge(1.8, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 800,
        onUpdate(_, ms) {
          const d = gapTrack(ms);
          topBar.setAttribute("y", (3 - d).toFixed(2));
          botBar.setAttribute("y", (18.4 + d).toFixed(2));
          shaft.setAttribute("d", `M12 ${(7 - d).toFixed(2)}V${(17 + d).toFixed(2)}`);
          topHead.setAttribute("d", `M9.9 ${(9.1 - d).toFixed(2)} 12 ${(7 - d).toFixed(2)} 14.1 ${(9.1 - d).toFixed(2)}`);
          botHead.setAttribute("d", `M9.9 ${(14.9 + d).toFixed(2)} 12 ${(17 + d).toFixed(2)} 14.1 ${(14.9 + d).toFixed(2)}`);
        },
      });
    },
  },

  // 143. trash-2 (lid hinges open -24° on exact left bin rim [5, 6], holds while hovered)
  "trash-2": {
    rung: 1,
    motionClass: "containers",
    means: "a trash bin: its lid hinges open",
    says: "The bin body holds steady while the lid swings open 24 degrees on its left rim hinge, staying open while hovered.",
    whyRung: "Pivoting directly on the left rim keeps the lid physically hinged to the body (L-39).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const lidParts = [...svg.querySelectorAll('[data-trash-part="lid"]')];
      const lid = wrapPart(lidParts, [5, 6]);
      // Pure rotation strictly pinned to the left bin rim hinge [5, 6]; -10° keeps painted handle inside 0..24 (P1.5)
      ctx.track(
        lid,
        {
          rotate: hinge(-10, { dur: 320, spring: MOTION.lid }),
        },
        340
      );
    },
  },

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
          x: go(-76, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
          rotate: go(-3.5, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
        },
        360
      );
      ctx.track(
        rPart,
        {
          x: go(76, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
          rotate: go(3.5, { dur: 300, ease: "spring", spring: SPRINGS.soft }),
        },
        360
      );
    },
  },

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
};
