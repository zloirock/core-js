import _Array$from from "@core-js/pure/actual/array/from";
import _filterMaybeArray from "@core-js/pure/actual/array/instance/filter";
import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
import _Array$of from "@core-js/pure/actual/array/of";
import _Map from "@core-js/pure/actual/map";
import _Object$values from "@core-js/pure/actual/object/values";
import _Symbol from "@core-js/pure/actual/symbol/constructor";
var _ref, _ref2, _ref3;
// A constructor handed to a standard-library method off what a builtin call returns stays narrow
// (`actual/symbol/constructor`), and built-ins core-js does not polyfill load nothing. The same
// method off an untyped receiver (`messages`) escapes its constructor (`actual/map`).
export const symbols = _mapMaybeArray(_ref = _Array$from(names)).call(_ref, _Symbol);
export const numbers = (_filterMaybeArray(_ref2 = String(text).split(',')) || 0).call(_ref2, Number);
export const patterns = (_flatMapMaybeArray(_ref3 = _Object$values(table)) || 0).call(_ref3, RegExp);
export const labelled = _Array$of(1, 2).every(String);
export const maps = _findMaybeArray(messages).call(messages, _Map);