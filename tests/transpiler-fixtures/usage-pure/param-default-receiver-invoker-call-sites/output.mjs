import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _entriesMaybeArray from "@core-js/pure/actual/array/instance/entries";
import _keysMaybeArray from "@core-js/pure/actual/array/instance/keys";
import _valuesMaybeArray from "@core-js/pure/actual/array/instance/values";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
import _Reflect$apply from "@core-js/pure/actual/reflect/apply";
// `.call`, `.apply` with an inline array, immediately-invoked `.bind`, and `Reflect.apply`
// all account for parameter defaults; an overriding argument or an opaque `apply` spread keeps
// generic dispatch (`_includes` / `_at`).
function viaCall(a = [1, 2]) {
  return _atMaybeArray(a).call(a, 0);
}
function viaApply(b = [1, 2]) {
  return _keysMaybeArray(b).call(b);
}
function viaBind(c = [1, 2]) {
  return _valuesMaybeArray(c).call(c);
}
function viaReflect(d = [1, 2]) {
  return _entriesMaybeArray(d).call(d);
}
function overridden(e = [1, 2]) {
  return _includes(e).call(e, 'a');
}
function opaqueApply(f = [1, 2]) {
  return _at(f).call(f, 0);
}
const spread = ['ab'];
export default [viaCall.call(null), viaApply.apply(null, []), viaBind.bind(null)(), _Reflect$apply(viaReflect, null, []), overridden.call(null, 'ab'), opaqueApply.apply(null, spread)];