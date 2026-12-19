import "core-js/modules/es.array.at";
// Reversing the fields makes the method observe the array on the constructor.
class Base {
  static items = 'xy';
}
class Derived extends Base {
  static items = [37];
  static result = this.read();
  static read() {
    return this.items.at(-1);
  }
}
export const result = Derived.result;