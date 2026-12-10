// Usage-global injects conservatively for both `Array` and the outer-loop reassignment `Map`
// (the re-entry bail keeping the pattern native is locked by the pure twin).
const out = [];
const reentered = { w: Array };
for (let round = 0; round < 2; round += 1) {
  for (const { from, of } of [reentered.w]) {
    reentered.w = Map;
    out.push(typeof from, typeof of);
  }
}
export { out };
