import "core-js/modules/es.string.at";
// The method runs while the inherited string is still visible.
class Base {
  items = 'xy';
}
class Derived extends Base {
  result = this.read();
  items = [37];
  read() {
    return this.items.at(-1);
  }
}
export const result = new Derived().result;