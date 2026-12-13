// Declared class instance reads method return annotation `: number[]` over an opaque body.
declare const raw: any;
class Foo {
  getItems(): number[] {
    return raw;
  }
}
declare const f: Foo;
f.getItems().at(-1);
