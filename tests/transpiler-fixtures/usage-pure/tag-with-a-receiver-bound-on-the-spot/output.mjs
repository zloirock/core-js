import _Array$from from "@core-js/pure/actual/array/from";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
var _ref, _ref2, _ref3;
// A tag can be a function whose receiver, a named object, is bound where the template stands.
// The template is an ordinary call of that function: its result and the methods read off it get
// their polyfills, a built-in static bound the same way included.
function css(parts) {
  this.style = parts[0];
  return parts;
}
const box = {};
const list = Array;
use(_at(_ref = css.bind(box)`red`).call(_ref, 0));
use(_includes(_ref2 = box.style).call(_ref2, 'r'));
use(_findLastMaybeArray(_ref3 = _Array$from.bind(list)`ab`).call(_ref3, it => it));