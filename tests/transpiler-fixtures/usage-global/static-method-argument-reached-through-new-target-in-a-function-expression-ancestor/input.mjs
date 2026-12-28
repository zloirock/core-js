// The ancestor is a function expression that calls the static method through `new.target` with
// another argument than the visible call passes. `Array.from` and `Iterator.from` both get
// their modules, next to the modules the `Iterator` reference itself brings.
let reader;
const Base = function () {
  reader = new.target.read(false);
};
class C extends Base {
  static read(fromArray) {
    return (fromArray ? Array : Iterator).from([1]);
  }
}
new C();
export const first = C.read(true);
export const rest = reader;
