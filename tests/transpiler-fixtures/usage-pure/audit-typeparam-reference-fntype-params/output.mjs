import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Generic outer fn whose return type references outer `T` ONLY inside a `TSFunctionType`
// parameter (`Parameters<(m: T) => void>[0]`): `hasAnyParamTypeRef` must walk function-type
// parameters so call-site substitution runs and `r.at(0)` narrows to `_atMaybeString`.
function wrap<T>(x: T): Parameters<(m: T) => void>[0] {
  return null as any;
}
const r = wrap<string>('a');
_atMaybeString(r).call(r, 0);