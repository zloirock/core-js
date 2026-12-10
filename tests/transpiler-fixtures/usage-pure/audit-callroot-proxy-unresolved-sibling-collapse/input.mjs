// A call/IIFE-rooted proxy navigation with an unresolved sibling key collapses `.self` / `.self?.`
// to `_self.Array` and `.window` to `_globalThis.Array` while extracting each distinct static.
function f({ from, length } = (() => globalThis)().self.Array) {
  return [from([1]), length];
}
function g({ of, prototype } = (() => globalThis)().window.Array) {
  return [of(1), prototype];
}
function opt({ fromAsync, name } = (() => globalThis)().self?.Array) {
  return [fromAsync([1]), name];
}
export { f, g, opt };
