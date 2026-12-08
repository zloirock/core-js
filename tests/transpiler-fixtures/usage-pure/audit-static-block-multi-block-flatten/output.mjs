import _Array$from from "@core-js/pure/actual/array/from";
// `var globalThis` inside a nested block of a `static {}` block hoists to the
// StaticBlock scope, so a read after that inner block stays local instead of
// rewriting to the globalThis polyfill.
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