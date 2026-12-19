import _Array$from from "@core-js/pure/actual/array/from";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
var _ref;
var _nativeArray$from = (_globalThis.Array || {}).from;
// Appending a fourth argument through the parameter makes Array the receiver
// of the Reflect.set operation. The following read sees the installed method.
function appendReceiver(args) {
  (_pushMaybeArray(args) || 0).call(args, Array);
}
const args = [_Map, 'from', replacement];
appendReceiver(args);
_Reflect$set(...args);
export const result = ((_ref = Array.from) === _nativeArray$from ? _Array$from : _ref).call(Array, [1]);