import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// Array-destructure `const [first, mid, last] = tup` from `[string, string[], string]`:
// polymorphic `.includes` / `.at` prove `first` & `last` narrow to String while `mid` narrows to Array.
declare const tup: [string, string[], string];
const [first, mid, last] = tup;
_includesMaybeString(first).call(first, 'a');
_atMaybeArray(mid).call(mid, 0);
_atMaybeString(last).call(last, 0);