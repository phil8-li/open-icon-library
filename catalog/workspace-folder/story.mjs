export default {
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
}
