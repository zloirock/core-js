// The constructor reads a computed key of the instance through `??=`, and the key can spell
// `constructor`: the class reaches its own static method there with another argument than the
// visible call passes. `Array.from` and `Iterator.from` both get their modules, next to the
// modules the `Iterator` reference itself brings.
let reader;
class C {
  constructor(key) {
    const Target = this[key] ??= Array;
    reader = Target.read(false);
  }
  static read(fromArray) {
    return (fromArray ? Array : Iterator).from([1]);
  }
}
new C('constructor');
export const first = C.read(true);
export const rest = reader;
