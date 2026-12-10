import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Array destructuring of an empty literal always takes the string default `'fallback'`,
// so `a.at(0)` narrows to the string-specific `at` ponyfill.
const [a = 'fallback'] = [];
_atMaybeString(a).call(a, 0);