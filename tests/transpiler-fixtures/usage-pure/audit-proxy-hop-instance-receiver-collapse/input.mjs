// Instance methods reached through proxy-hop `Array.prototype` receivers collapse their proxy
// hops to `_self.Array.prototype` (`_sliceMaybeArray`, `_flatMaybeArray`, native `indexOf`).
const sliced = globalThis.self.Array.prototype.slice.call([1, 2, 3], 1);
const found = globalThis.self.Array.prototype.indexOf.call([1, 2, 3], 2);
const flat = globalThis.self.window.Array.prototype.flat.call([[1]]);
export { sliced, found, flat };
