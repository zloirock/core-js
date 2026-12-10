// Generic outer fn returning a `TSTypeLiteral` whose method parameter references outer `T`
// (`{ foo(cb: (v: T) => void): void }`): `hasAnyParamTypeRef` must walk `TSMethodSignature` params
// so call-site substitution runs and the callback parameter narrows `v.at(0)` to `_atMaybeString`.
function wrap<T>(x: T): { foo(cb: (v: T) => void): void } { return null as any; }
const obj = wrap('a');
obj.foo(v => { v.at(0); });
