export default {
  // 100. paperclip (continuous bent-wire loop trace keeping >=78% ink visible — L-20)
  paperclip: closedLoopTrace({
    getPath: (svg) => shapeContainer(svg).querySelector("path"),
    means: "a paperclip: one continuous bent wire spiral",
    says: "A smooth circuit traces the continuous bent wire from inner loop to outer bend while keeping the clip silhouette intact.",
    whyRung: "A paperclip is one bent wire with no separate part to move. A short gap runs along the wire to show its path, and most of the clip stays visible.",
    duration: 860,
  }),
}
