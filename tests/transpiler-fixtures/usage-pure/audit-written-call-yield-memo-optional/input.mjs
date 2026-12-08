// A kept write of a call result keeps `?.window` in both the direct and dropped-hop
// forms so a nullish call yield or absent `window` still short-circuits.
const ca = () => globalThis;
const ca2 = () => globalThis;
let held, heldRoot;
export const writtenCall = (held = ca())?.window?.Array.of(1).at(0);
export const renderedDrop = (heldRoot = ca2())?.window?.self?.Array.of(3).at(0);
export { held, heldRoot };
