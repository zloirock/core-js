import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
import _Object$setPrototypeOf from "@core-js/pure/actual/object/set-prototype-of";
import _Reflect from "@core-js/pure/actual/reflect";
var _ref;
// Under Firefox 30 (`Object.setPrototypeOf` polyfilled), an early closure query before the guarded
// install narrows `owners.includes(1)` to `_includesMaybeArray`, while the later query currently
// falls back to generic `_at` after the guard render (tracked separately).
const owners = {};
export const early = () => _includesMaybeArray(owners).call(owners, 1);
_ref = c ? Object : _Reflect, _ref === Object ? _Object$setPrototypeOf(owners, Array.prototype) : _ref.setPrototypeOf(owners, Array.prototype);
export const late = _at(owners).call(owners, -1);