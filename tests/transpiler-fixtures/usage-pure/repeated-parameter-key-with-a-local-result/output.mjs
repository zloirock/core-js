import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// A local result does not shadow the default receiver.
// The first read still needs its polyfill when the second opts out.
function read(_ref = void 0) {
  let _ref2 = false;
  let _ref3 = _ref === void 0 ? (_ref2 = true, Array) : _ref,
    {} = _ref3,
    {
      from: first
    } = _ref2 ? {
      from: _Array$from
    } : _ref3,
    {
      // core-js-disable-next-line
      from: second
    } = _ref3,
    {
      of
    } = _ref2 ? {
      of: _Array$of
    } : _ref3;
  const result = [first, second, of];
  return result;
}