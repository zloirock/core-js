// A static block has its own variable scope: `var globalThis` inside it shadows
// `globalThis` there, while the surrounding arrow function still rewrites its read.
const { Array: { from } } = globalThis, K = (() => {
  class Inner {
    static {
      var globalThis = 'static-shadow';
      Inner.tag = globalThis;
    }
  }
  return [Inner.tag, globalThis.Array];
})();
export { from, K };
