import _globalThis from "@core-js/pure/actual/global-this";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// The native slot must not come from the constructor polyfill.
// The enabled read still needs its own polyfill.
export function read(_ref = void 0) {
  let _ref2 = false;
  let _ref3 = _ref === void 0 ? (_ref2 = true, function (object, key) {
      return object[key];
    }(_globalThis, "Map") || {}) : _ref,
    {} = _ref3,
    {
      groupBy: first
    } = _ref2 ? {
      groupBy: _Map$groupBy
    } : _ref3,
    {
      // core-js-disable-next-line
      groupBy: second
    } = _ref3;
  return [first, second];
}