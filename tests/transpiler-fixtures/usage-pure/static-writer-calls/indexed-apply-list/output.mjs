import _Reflect$apply from "@core-js/pure/actual/reflect/apply";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Apply reads indexed elements even when a spread of the same list would be empty.
const args = [Object, 'groupBy', () => 17];
args[_Symbol$iterator] = function* () {};
_Reflect$apply(_Reflect$set, null, args);
export const result = Object.groupBy('a', String);