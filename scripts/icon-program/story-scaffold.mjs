// Motion Scaffolding (`icon:story`).
// Builds a starter catalog/<id>/story.mjs from a compiled icon program's motion metadata
// (`anchor`, `actors`, `pivot`). Leaves `verb`, `means`, `says`, `whyRung`, and key poses
// explicitly marked TODO and throws a coded ICON_STORY_INCOMPLETE error until authored.
// Never invents a default wiggle.

import { compileProgram } from "./compiler.mjs"
import { ERROR_CODES, IconProgramError } from "./errors.mjs"

/**
 * Generate a starter `catalog/<id>/story.mjs` source string from an icon program or compiled result.
 * Requires `program.motion` with `anchor`, `actors`, and `pivot`.
 */
export function scaffoldStory(input, { group } = {}) {
  const compiled = input?.primary && input?.svg ? input : compileProgram(input)
  const { id, motion, primary } = compiled
  if (!motion) {
    throw new IconProgramError(
      ERROR_CODES.INVALID_PROGRAM,
      `Program "${id}" has no "motion" metadata. Add motion: { anchor, actors, pivot } before scaffolding story.mjs.`,
    )
  }
  if (!motion.anchor.length) {
    throw new IconProgramError(
      ERROR_CODES.INVALID_PROGRAM,
      `Program "${id}" motion.anchor is empty. Name the part(s) that hold still (available: ${primary.parts.map((p) => p.name).join(", ")}).`,
    )
  }
  if (!motion.actors.length) {
    throw new IconProgramError(
      ERROR_CODES.INVALID_PROGRAM,
      `Program "${id}" motion.actors is empty. Name the part(s) that move (available: ${primary.parts.map((p) => p.name).join(", ")}).`,
    )
  }

  const motionClass = group ?? motion.group ?? "TODO_MOTION_CLASS"
  const [px, py] = motion.pivot
  const pivotComment = motion.pivotSpec ? `${JSON.stringify(motion.pivotSpec)} -> [${px}, ${py}]` : `[${px}, ${py}]`

  const actorDecls = motion.actors.map((name) => {
    const sel = motion.selectors[name]
    const varName = name.replace(/[^a-zA-Z0-9_$]/g, "_")
    return `      const ${varName}Node = svg.querySelectorAll(${JSON.stringify(sel.tag)})[${sel.tagIndex}]; // part "${name}" (child #${sel.childIndex})`
  })
  const anchorNotes = motion.anchor.map((name) => {
    const sel = motion.selectors[name]
    return `      // Anchor (holds still): "${name}" -> ${sel.tag}[${sel.tagIndex}] (child #${sel.childIndex})`
  })
  const actorVars = motion.actors.map((name) => `${name.replace(/[^a-zA-Z0-9_$]/g, "_")}Node`)
  const wrapTarget = actorVars.length === 1 ? actorVars[0] : `[${actorVars.join(", ")}]`

  const code = `import { timeline, wrapPart } from "../../site/engine/story-builders.mjs"

export default {
  // ${id} — TODO: describe the one physical verb performed by ${motion.actors.join(", ")} around pivot ${pivotComment} while ${motion.anchor.join(", ")} holds.
  ${JSON.stringify(id)}: {
    rung: 1, // TODO: confirm rung (1 = existing parts act, 2 = added marks, 3 = drawing is the act)
    motionClass: ${JSON.stringify(motionClass)},
    verb: "TODO: name the single physical verb (never a generic wiggle)",
    means: "TODO: what this icon represents and what happens when triggered",
    says: "TODO: plain-English description of what holds still and what moves",
    whyRung: "TODO: explain why this rung fits the meaning (plain prose, no rubric codes)",
    holds: false, // TODO: true if hover previews a held state, false for one-shot
    duration: 520, // TODO: 600–850 ms one-shot, or 300–460 ms held
    animate(svg, ctx) {
${anchorNotes.join("\n")}
${actorDecls.join("\n")}
      const actor = wrapPart(${wrapTarget}, [${px}, ${py}]);
      void actor; void ctx; void timeline;
      // TODO: author explicit (ms, value) key poses for the verb above, then remove this guard.
      const err = new Error("${ERROR_CODES.STORY_INCOMPLETE}: Fill in verb, means, says, whyRung, and key poses for ${id} before shipping — never use a default wiggle.");
      err.code = "${ERROR_CODES.STORY_INCOMPLETE}";
      throw err;
    },
  },
}
`

  return {
    id,
    code,
    motion,
  }
}
