// Static getter return annotation `: number[]` narrows an opaque body.
declare const raw: any;
class Foo {
  static get items(): number[] { return raw; }
}
Foo.items.at(-1);
