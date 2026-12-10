// A `for`-init destructuring a native static (`Math.floor`) off a probed realm retains the guard
// and leaves the pattern intact.
let f2 = 0;
for (const { Math: { floor: viaForInitAnchor } } = (globalThis.window?.self); f2 < 1; f2++) { void viaForInitAnchor; }
export { f2 };
