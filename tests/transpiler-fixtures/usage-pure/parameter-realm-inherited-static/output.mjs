import _globalThis from "@core-js/pure/actual/global-this";
import _RangeError$isError from "@core-js/pure/actual/range-error/is-error";
// Null skips both keys and the argument. A live realm or user object supplies the constructor.
let steps = '';
function read(g) {
  var _ref;
  return null == g ? void 0 : (_ref = g[steps += 'owner', 'RangeError'], steps += 'key', _ref === RangeError ? _RangeError$isError((steps += 'arg', 0)) : _ref.isError((steps += 'arg', 0)));
}
read(null);
read(_globalThis);
read({
  RangeError: {
    isError() {
      return this.value;
    },
    value: 29
  }
});