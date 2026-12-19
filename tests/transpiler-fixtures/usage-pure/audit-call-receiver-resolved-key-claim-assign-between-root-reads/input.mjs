// An assignment in the first argument separates the outer Array.of receiver and the inner Math.trunc receiver.
let hops = 0;
export const assignBetweenRootReads = globalThis.window?.self.Array.of((hops = 1), globalThis.window?.self.Math.trunc(2.5));
export { hops };
