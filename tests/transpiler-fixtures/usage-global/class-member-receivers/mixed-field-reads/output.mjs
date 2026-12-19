import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Both the inherited string and the installed array reach the same method body.
class Base {
  static items = 'xy';
}
class Derived extends Base {
  static result = this.read();
  static items = [37];
  static read() {
    return this.items.at(-1);
  }
}
export const result = [Derived.result, Derived.read()];