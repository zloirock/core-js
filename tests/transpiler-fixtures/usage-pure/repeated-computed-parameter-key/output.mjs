import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// A constant key selects the same static at both positions.
// Keep the first read native and serve the second even on a single pass.
const key = 'from';
export function read(_ref = void 0) {
  let _ref2 = false;
  let _ref3 = _ref === void 0 ? (_ref2 = true, Array) : _ref,
    {} = _ref3,
    {
      // core-js-disable-next-line
      [key]: first
    } = _ref3,
    {
      [key]: second
    } = _ref2 ? {
      from: _Array$from
    } : _ref3,
    {
      of
    } = _ref2 ? {
      of: _Array$of
    } : _ref3;
  return [first, second, of];
}