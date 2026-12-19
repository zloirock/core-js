import "core-js/modules/es.array.at";
// `this` in a static method of a non-exported class resolves static field `items = [1, 2, 3]`,
// narrowing `this.items.at(0)` strictly to `es.array.at`.
class C {
  static items = [1, 2, 3];
  static first() {
    return this.items.at(0);
  }
}
C.first();