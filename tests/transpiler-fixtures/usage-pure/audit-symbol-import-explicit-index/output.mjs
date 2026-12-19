import _isIterable from "@core-js/pure/actual/is-iterable";
// Synthetic `/index.js` suffix specifier (`@core-js/pure/actual/symbol/iterator/index.js`):
// exercises the pure-import regex's optional `/index.js` matcher so `_Iter in obj` rewrites to
// `_isIterable(obj)` (the on-disk `.js` file path is covered by `-iterator-import-js-extension`).
import _Iter from "@core-js/pure/actual/symbol/iterator/index.js";
const a = _isIterable(obj);
export { a };