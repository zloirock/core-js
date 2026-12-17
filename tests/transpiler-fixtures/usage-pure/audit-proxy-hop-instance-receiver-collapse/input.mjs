// Instance methods reached through proxy-hop `Array.prototype` receivers collapse their proxy
// hops to `_self.Array.prototype` (`_sliceMaybeArray`, `_flatMaybeArray`, native `reverse`).
const sliced = globalThis.self.Array.prototype.slice.call([1, 2, 3], 1);
const reversed = globalThis.self.Array.prototype.reverse.call([1, 2, 3]);
const flat = globalThis.self.window.Array.prototype.flat.call([[1]]);
export { sliced, reversed, flat };
