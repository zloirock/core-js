import _Reflect$set from "@core-js/pure/actual/reflect/set";
// The alias still names Reflect.set when it installs groupBy. Clearing it later leaves the installed function in place.
let put = _Reflect$set;
put(Object, 'groupBy', () => 7);
put = null;
export const result = Object.groupBy();