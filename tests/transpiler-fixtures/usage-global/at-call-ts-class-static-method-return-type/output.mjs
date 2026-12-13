import "core-js/modules/es.array.at";
// Static method return annotation `: number[]` narrows an opaque body.
declare const raw: any;
class Foo {
  static getItems(): number[] {
    return raw;
  }
}
Foo.getItems().at(-1);