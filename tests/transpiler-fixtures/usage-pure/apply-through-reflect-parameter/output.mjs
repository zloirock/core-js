import _Reflect$apply from "@core-js/pure/actual/reflect/apply";
import _Reflect from "@core-js/pure/actual/reflect/namespace";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
// Both invokers come from the supplied Reflect namespace. The following call
// must observe the method installed by Reflect.set.
function update(R) {
  _Reflect$apply.call(null, _Reflect$set, null, [Object, 'groupBy', () => 29]);
}
update(_Reflect);
export const result = Object.groupBy();