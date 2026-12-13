// Zero-argument `super.from(/* none */)`, `this.of(/* none */)`, and chained `.flat(// tail)` calls emit no leading comma.
const a = [[1]];
class A extends Array {
  static f() { return super.from(/* none */); }
  static g() { return this.of(/* none */); }
}
export const inherited = A.f();
export const inheritedViaThis = A.g();
export const hops = a.flat(
).flat(// tail
);
