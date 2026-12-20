// Calling bump in the first argument separates the outer Array.of receiver and the inner Math.trunc receiver.
let hops = 0;
function bump() {
  hops += 1;
  return 0;
}
export const callBetweenRootReads = globalThis.window?.self.Array.of(bump(), globalThis.window?.self.Math.trunc(1.5));
export { hops };
