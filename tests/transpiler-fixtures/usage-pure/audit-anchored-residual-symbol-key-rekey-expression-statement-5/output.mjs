import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Symbol from "@core-js/pure/actual/symbol/constructor";
import _WeakMap from "@core-js/pure/actual/weak-map";
// An unknown `Symbol.foo` key in an anchored residual polyfills the `Symbol` constructor read
// alongside the sibling static extraction.
const {
  WeakMap: {
    [_Symbol.foo]: c
  },
  Object: {
    fromEntries: fe3
  }
} = {
  WeakMap: _WeakMap,
  Object: {
    fromEntries: _Object$fromEntries
  }
};
c;
fe3(z);