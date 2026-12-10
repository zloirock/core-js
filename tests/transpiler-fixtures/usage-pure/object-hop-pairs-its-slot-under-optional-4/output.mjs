import _globalThis from "@core-js/pure/actual/global-this";
import _Promise from "@core-js/pure/actual/promise";
// A numeric key (`0`) written via `holder[0] = other` keeps the level whole and guards `Promise`
// on `_ref === _globalThis`.
const other = {};
const holder = {
  0: _globalThis
};
holder[0] = other;
const {
    0: _ref
  } = holder,
  keptByWrite = _ref === _globalThis ? _Promise : _ref.Promise;
export default [keptByWrite];