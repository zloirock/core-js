import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Keep the getter on the default object and evaluate the key once.
function read(_ref = void 0) {
  let _ref3 = false;
  let {
      [key()]: _ref2
    } = _ref === void 0 ? (_ref3 = true, {
      value: 7,
      get row() {
        return [this.value];
      }
    }) : _ref,
    {} = _ref2,
    at = _atMaybeArray(_ref2);
  return at.call([7], 0);
}
function key() {
  observe();
  return 'row';
}
use(read());