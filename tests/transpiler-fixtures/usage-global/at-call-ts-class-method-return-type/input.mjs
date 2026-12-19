// Class method return annotation `: number[]` narrows an opaque body.
declare const raw: any;
class Foo {
  getItems(): number[] {
    return raw;
  }
}
const f = new Foo();
f.getItems().at(-1);
