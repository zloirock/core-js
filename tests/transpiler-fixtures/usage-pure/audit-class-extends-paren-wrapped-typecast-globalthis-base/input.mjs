// `class C extends ((globalThis as any).Array)<string[]> {}` strips both parentheses and the type
// assertion so `globalThis.Array` resolves as the base class and `c.includes('x')` narrows to `_includesMaybeArray`.
class C extends ((globalThis as any).Array)<string[]> {}
const c = new C();
c.includes('x');
