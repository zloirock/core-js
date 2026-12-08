// `var globalThis` inside a nested block of a `static {}` block hoists to the
// StaticBlock scope, so a read after that inner block stays local instead of
// rewriting to the globalThis polyfill.
const { Array: { from } } = globalThis, K = (() => {
  let acc = '';
  class Inner {
    static {
      Inner.first = 1;
    }
    static {
      {
        var globalThis = 'shadow';
      }
      acc = globalThis.toString();
    }
  }
  Inner;
  return acc;
})();
export { from, K };
