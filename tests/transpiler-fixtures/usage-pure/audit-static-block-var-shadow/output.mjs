import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// A static block has its own variable scope: `var globalThis` inside it shadows
// `globalThis` there, while the surrounding arrow function still rewrites its read.
const {
    Array: {
      from
    }
  } = {
    Array: {
      from: _Array$from
    }
  },
  K = (() => {
    class Inner {
      static {
        var globalThis = 'static-shadow';
        Inner.tag = globalThis;
      }
    }
    return [Inner.tag, _globalThis.Array];
  })();
export { from, K };