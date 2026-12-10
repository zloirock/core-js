import _Array$from from "@core-js/pure/actual/array/from";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _globalThis from "@core-js/pure/actual/global-this";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Nested-proxy destructure with a sibling `[Symbol.iterator]: iter` computed key off an alias
// `obj = globalThis`: both emitters replace the RHS with a single mirrored literal whose
// `[_Symbol$iterator]` getter delegates to `_getIteratorMethod(_globalThis)`.
const obj = _globalThis;
const {
  Array: {
    from
  },
  [_Symbol$iterator]: iter
} = {
  Array: {
    from: _Array$from
  },
  get [_Symbol$iterator]() {
    return _getIteratorMethod(_globalThis);
  }
};
console.log(from, iter);