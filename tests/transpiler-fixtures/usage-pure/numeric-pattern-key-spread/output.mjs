import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
var _ref;
// An unresolved numeric slot keeps the runtime owner of Array.of.
const shifted = [...src, _globalThis];
const {
  0: unknown
} = shifted;
export const alsoKept = (_ref = unknown.Array, _ref === Array ? _Array$of(1) : _ref.of(1));