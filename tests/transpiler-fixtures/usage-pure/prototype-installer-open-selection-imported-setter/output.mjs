import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
import _Object$setPrototypeOf from "@core-js/pure/actual/object/set-prototype-of";
import _Reflect from "@core-js/pure/actual/reflect";
import _Reflect$setPrototypeOf from "@core-js/pure/actual/reflect/set-prototype-of";
var _ref;
// Under Firefox 30 (`Object.setPrototypeOf` polyfilled), selecting setter functions directly
// preserves the installed Array family (`_includesMaybeArray`), while the guard rendered over
// selected owners currently falls back to generic `_at` (tracked separately).
const owners = {};
_ref = c ? Object : _Reflect, _ref === Object ? _Object$setPrototypeOf(owners, Array.prototype) : _ref.setPrototypeOf(owners, Array.prototype);
export const a = _at(owners).call(owners, -1);
const setters = {};
(c ? _Object$setPrototypeOf : _Reflect$setPrototypeOf)(setters, Array.prototype);
export const b = _includesMaybeArray(setters).call(setters, 1);