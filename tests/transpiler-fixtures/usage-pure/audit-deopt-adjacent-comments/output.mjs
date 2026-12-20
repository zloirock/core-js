import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Adjacent block comments after `?.` before a property name, computed bracket,
// and optional call arguments preserve every comment and still rewrite each method.
const a = arr /* a */ /* b */ == null ? void 0 : _at(arr).call(arr, 0);
const b = arr /* a */ /* b */ == null ? void 0 : _flatMapMaybeArray(arr).call(arr, _ => [_]);
const c = arr == null ? void 0 : _includes(arr)?.call(arr, 1)
/* a */
/* b */
;