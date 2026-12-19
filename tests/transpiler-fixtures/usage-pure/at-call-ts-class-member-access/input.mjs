// Class field type annotation `: number[]` narrows an opaque initializer.
declare const raw: any;
class Foo {
  items: number[] = raw;
}
const f = new Foo();
f.items.at(-1);
