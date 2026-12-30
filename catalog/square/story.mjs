export default {
  // 133. square (clean 360° perimeter circuit keeping >=78% ink visible — L-20)
  square: closedLoopTrace({
    getPath: (svg) => svg.querySelector("rect"),
    means: "a rounded square: a clean closed frame",
    says: "A continuous trace glides around all four rounded sides while keeping the square frame intact.",
    duration: 780,
  }),
}
