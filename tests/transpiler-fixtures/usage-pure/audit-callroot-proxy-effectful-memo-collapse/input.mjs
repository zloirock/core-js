// An effectful IIFE-rooted proxy chain with an unresolved sibling key memoizes the receiver once
// through a function parameter and collapses `.self` to `_self.Array` (`((() => ...)(), _self).Array`).
function eff() {}
function f({ from, length } = (() => {
  eff();
  return globalThis;
})().self.Array) {
  return [from([1]), length];
}
export { f };
