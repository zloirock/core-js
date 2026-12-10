// Historical compose-overlap shapes: a non-poly call hop between optional and polyfill (`r1`),
// `?.` inside a computed string key (`r2`), and an optional read on a static `super.of?.name` in a static method.
export const r1 = a?.b.c().at(0);
export const r2 = obj?.['a?.b'].includes(z);
class C extends Array {
  static m() { return super.of?.name; }
}
export const c = C.m();
