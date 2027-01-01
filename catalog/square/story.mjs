export default {
  // 133. square (clean 360° perimeter circuit keeping >=78% ink visible — L-20)
  square: closedLoopTrace({
    getPath: (svg) => svg.querySelector("rect"),
    means: "a rounded square: a clean closed frame",
    says: "A continuous trace glides around all four rounded sides while keeping the square frame intact.",
    whyRung: "A plain square has no inner part to act, and turning it would suggest rotation. A short gap travels around the edge while the frame stays in place.",
    duration: 780,
  }),
}
