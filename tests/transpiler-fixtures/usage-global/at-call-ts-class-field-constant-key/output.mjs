import "core-js/modules/es.array.at";
// The constant key names an array-typed class field. Its at call selects the array polyfill.
class Foo {
  items: number[] = [];
}
const f = new Foo();
const key = 'items';
f[key].at(-1);