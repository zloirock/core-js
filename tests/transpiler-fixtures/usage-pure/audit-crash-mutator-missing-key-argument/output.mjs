import _at from "@core-js/pure/actual/instance/at";
import _Object$defineProperty from "@core-js/pure/actual/object/define-property";
import _Reflect$defineProperty from "@core-js/pure/actual/reflect/define-property";
import _Reflect$deleteProperty from "@core-js/pure/actual/reflect/delete-property";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
// Analyze a missing key argument on all four mutators. On an ordinary target, the defineProperty calls
// throw for the missing descriptor. The Reflect delete and set operations use the key 'undefined'.
_Object$defineProperty(target);
_Reflect$defineProperty(target);
_Reflect$deleteProperty(target);
_Reflect$set(target);
export const seen = _at(rows).call(rows, 0);