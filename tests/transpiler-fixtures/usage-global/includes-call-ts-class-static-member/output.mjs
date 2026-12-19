import "core-js/modules/es.array.includes";
// Static field annotation `: number[]` narrows `Foo.items.includes(1)` to `es.array.includes` despite an opaque initializer.
declare const raw: any;
class Foo {
  static items: number[] = raw;
}
Foo.items.includes(1);