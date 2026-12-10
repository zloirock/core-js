import _Array$from from "@core-js/pure/actual/array/from";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _globalThis from "@core-js/pure/actual/global-this";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Nested-proxy destructure with `[Symbol.iterator]: { next }` off `obj = globalThis`:
// replaces the RHS with a single mirrored literal whose `[_Symbol$iterator]` getter delegates
// to `_getIteratorMethod(_globalThis)`, preserving the nested `{ next }` pattern.
const obj = _globalThis;
const {
  Array: {
    from
  },
  [_Symbol$iterator]: {
    next
  }
} = {
  Array: {
    from: _Array$from
  },
  get [_Symbol$iterator]() {
    return _getIteratorMethod(_globalThis);
  }
};
console.log(from, next);