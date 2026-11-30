import _Reflect$apply from "@core-js/pure/actual/reflect/apply";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
// The saved invoker writes the method read by the following call. Keep that read on its original owner.
const install = _Reflect$apply.bind(null, _Reflect$set, null);
install([Object, 'groupBy', () => 7]);
export const result = Object.groupBy();