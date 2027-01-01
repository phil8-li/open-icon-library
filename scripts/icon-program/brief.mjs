// Glyph Brief & Starter Program Scaffolder (`icon:brief`).
// Produces a structured brief (meaning -> 3 metaphor ideas -> peers -> 16px survival detail)
// and a clean starter `program.mjs` ready to iterate with `icon:draw`, `icon:fit`, and `icon:story`.

import { OPTICAL_CLASSES, FALLBACK_CLASS_LIMITS } from "./classes.mjs"
import { ERROR_CODES, IconProgramError } from "./errors.mjs"

const DEFAULT_SHAPE_BY_CLASS = {
  round: `    body: {
      type: "circle",
      r: 9.5,
      centeredOn: "canvas",
    },`,
  square: `    body: {
      type: "rect",
      width: 18,
      height: 18,
      rx: 3,
      centeredOn: "canvas",
    },`,
  tall: `    body: {
      type: "rect",
      width: 16,
      height: 20,
      rx: 3,
      centeredOn: "canvas",
    },`,
  wide: `    body: {
      type: "rect",
      width: 20,
      height: 16,
      rx: 3,
      centeredOn: "canvas",
    },`,
  diagonal: `    shaft: {
      type: "line",
      from: [4, 20],
      to: [20, 4],
    },`,
  letter: `    stem: {
      type: "line",
      from: [12, 3],
      to: [12, 21],
    },`,
  sparse: `    bar: {
      type: "line",
      from: [4, 12],
      to: [20, 12],
    },`,
}

/** Generate a structured design brief Markdown + starter program.mjs for a new icon concept. */
export function createBrief({ id, concept = "", cls = "square", peers = [] }) {
  if (typeof id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
    throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Brief requires a kebab-case --id (e.g. "message-circle"), got ${JSON.stringify(id)}.`)
  }
  if (!OPTICAL_CLASSES.includes(cls)) {
    throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Unknown --class "${cls}". Use one of: ${OPTICAL_CLASSES.join(", ")}.`)
  }
  const classInfo = FALLBACK_CLASS_LIMITS[cls]
  const peerList = peers.length ? peers : ["search", "bell", "settings"]
  const title = concept || id.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ")

  const briefMarkdown = `# Icon Brief: \`${id}\`

- **Concept & meaning:** ${title} — describe what the user does or sees when this icon appears.
- **Optical class:** \`${cls}\` (${classInfo.keyline}; target ink extent ${classInfo.maxExtent[0]}–${classInfo.maxExtent[1]}u, ink share ${Math.round(classInfo.coverage[0] * 100)}–${Math.round(classInfo.coverage[1] * 100)}%).
- **Peers (neighbour row):** ${peerList.map((p) => `\`${p}\``).join(", ")}
- **16 px survival test:** Name the single silhouette + inner detail that must remain unmistakable at 16 px.

## Three metaphor ideas (pick one before writing geometry)

1. **Idea A (direct object):** _Describe silhouette, inner mark, and risk at 16 px._
2. **Idea B (gesture / action):** _Describe silhouette, inner mark, and risk at 16 px._
3. **Idea C (minimal symbol):** _Describe silhouette, inner mark, and risk at 16 px._

**Chosen idea & why:** _Pick the clearest silhouette at 16 px with gaps >= 1.5u._

## Next commands

\`\`\`sh
npm run icon:draw -- <path-to-program.mjs> --out catalog/${id}/icon.svg
npm run icon:fit -- <path-to-program.mjs>
npm run icon:story -- <path-to-program.mjs> --out catalog/${id}/story.mjs
node scripts/render-sheet.mjs --out /tmp/${id}-row.png --sizes 16,20,24 --dpr 1 svg/${peerList[0]}.svg catalog/${id}/icon.svg svg/${peerList[1] ?? peerList[0]}.svg
\`\`\`
`

  const programCode = `// Icon program for "${id}" (class: ${cls}).
// Edit named parts and declarative relations; run \`npm run icon:draw\` and \`npm run icon:fit\`.

export default {
  id: ${JSON.stringify(id)},
  class: ${JSON.stringify(cls)},
  parts: {
${DEFAULT_SHAPE_BY_CLASS[cls]}
  },
  motion: {
    anchor: ${JSON.stringify(cls === "diagonal" ? "shaft" : cls === "letter" ? "stem" : cls === "sparse" ? "bar" : "body")},
    actors: [${JSON.stringify(cls === "diagonal" ? "shaft" : cls === "letter" ? "stem" : cls === "sparse" ? "bar" : "body")}],
    pivot: "${cls === "diagonal" ? "shaft" : cls === "letter" ? "stem" : cls === "sparse" ? "bar" : "body"}.center",
  },
}
`

  return { id, class: cls, briefMarkdown, programCode }
}
