import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// Run the key effect while keeping the opted-out read native.
// The second pass must respect the directive on the generated read.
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
      [(log.push(2), 'from')]: second
    } = _ref3,
    {
      of
    } = _ref2 ? {
      of: _Array$of
    } : _ref3;
  return [first, second, of];
}
use(read);