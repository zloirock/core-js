import "core-js/modules/es.array.at";
// Class method return annotation `: number[]` narrows an opaque body.
declare const raw: any;
class Foo {
  getItems(): number[] {
    return raw;
  }
}
const f = new Foo();
f.getItems().at(-1);