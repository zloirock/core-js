import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _repeatMaybeString from "@core-js/pure/actual/string/instance/repeat";
var _ref;
// `include: ['es.array.find|es.string.repeat']` on Chrome 130 (where all three methods are
// native): pattern compilation wraps the alternation in `(?:...)` so anchors apply to the whole
// alternation. `Array#find` and `String#repeat` are forced, while `Array#findIndex` stays native
// (unwrapped anchors would let `^es.array.find` match `es.array.find-index`).
export const a = (_findMaybeArray(_ref = [1, 2, 3]) || 0).call(_ref, Boolean);
export const i = [1, 2, 3].findIndex(Boolean);
export const s = _repeatMaybeString('hi').call('hi', 3);