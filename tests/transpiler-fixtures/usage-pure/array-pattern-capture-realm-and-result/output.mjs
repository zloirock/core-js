import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map";
import _Promise$race from "@core-js/pure/actual/promise/race";
var _ref;
// Array-pattern destructuring over a realm element keeps the captured realm value,
// computed-key evaluation order, and assignment expression result.
const log = [];
const [,] = [_globalThis];
const {
  groupBy
} = _Map;
const name = _nameMaybeFunction(_Map);
const {
  [(_pushMaybeArray(log) || 0).call(log, typeof groupBy)]: other
} = _globalThis;
const target = {};
const source = ([{}] = _ref = [_globalThis], target.race = _Promise$race, _ref);
export { groupBy, name, other, source, target, log };