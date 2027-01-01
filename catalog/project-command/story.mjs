export default {
  // 112. project-command (⌘ 4-loop continuous 360° circuit keeping >=78% ink visible — L-20)
  "project-command": closedLoopTrace({
    getPath: (svg) => svg.querySelector("path"),
    means: "a command knot: a continuous four-loop circuit",
    says: "A continuous trace flows smoothly through all four loops while keeping the knot silhouette whole.",
    whyRung: "The command sign is one unbroken line with four loops. Nothing can move on its own, so a short gap follows the line through every loop.",
    duration: 720,
  }),
}
