import _Array$from from "@core-js/pure/actual/array/from";
import _valuesMaybeArray from "@core-js/pure/actual/array/instance/values";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Computed method key `[globalThis.Symbol.iterator]` collapses directly to `[_Symbol$iterator]`
// (without importing `_globalThis`) beside a multi-declarator global destructure.
const {
    Array: {
      from
    }
  } = {
    Array: {
      from: _Array$from
    }
  },
  kls = (() => {
    class C {
      [_Symbol$iterator]() {
        var _ref;
        return _valuesMaybeArray(_ref = []).call(_ref);
      }
    }
    return new C();
  })();
export { from, kls };