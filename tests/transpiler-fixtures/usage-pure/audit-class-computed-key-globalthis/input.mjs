// Computed method key `[globalThis.Symbol.iterator]` collapses directly to `[_Symbol$iterator]`
// (without importing `_globalThis`) beside a multi-declarator global destructure.
const { Array: { from } } = globalThis, kls = (() => {
  class C {
    [globalThis.Symbol.iterator]() { return [].values(); }
  }
  return new C();
})();
export { from, kls };
