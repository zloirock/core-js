// The method returns another method's array result. Its caller selects the array at helper.
class Foo {
  getStr(): string[] { return []; }
  test() { return this.getStr(); }
}
declare const f: Foo;
f.test().at(0);
