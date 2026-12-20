import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _globalThis from "@core-js/pure/actual/global-this";
// `class C extends ((globalThis as any).Array)<string[]> {}` strips both parentheses and the type
// assertion so `globalThis.Array` resolves as the base class and `c.includes('x')` narrows to `_includesMaybeArray`.
class C extends _globalThis.Array<string[]> {}
const c = new C();
_includesMaybeArray(c).call(c, 'x');