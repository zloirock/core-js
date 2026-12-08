import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
// An effectful iterator key over an array literal runs the key effect ahead of
// `_getIteratorMethod([1, 2])` directly without allocating a temporary ref.
const name = (se(), _nameMaybeFunction(_getIteratorMethod([1, 2])));
export { name };