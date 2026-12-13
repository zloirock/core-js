// Class getter return annotation `: number[]` narrows an opaque body.
declare const raw: any;
class Foo {
  get items(): number[] { return raw; }
}
new Foo().items.at(-1);
