import "core-js/modules/es.array.at";
// Flow class method return-type annotation narrows `f.getItems().at(-1)` when the body returns an opaque value.
declare var raw: any;
class Foo {
  getItems(): Array<number> {
    return raw;
  }
}
const f = new Foo();
f.getItems().at(-1);