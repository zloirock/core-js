// A claimable static method inside a kept-assign call tail claims inside the outer guard's
// branch (`_Array$from`), matching the plain navigation control (`globalThis.self.Array.of(4)`
// -> `_Array$of(4)`).
let k;
export const keptFrom = (k = globalThis.window)?.self.Array.from([4]).at(0);
// control: the same navigation claims a polyfilled static directly when nothing captures it
export const liveOf = globalThis.self.Array.of(4);
