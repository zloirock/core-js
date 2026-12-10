// Nested classes resolve `super.<static>` against the nearest enclosing superclass: inner `B`
// injects `es.object.from-entries` and outer `A` injects `es.map.group-by`.
class A extends Map {
  static f() {
    class B extends Object {
      static g() { return super.fromEntries([]); }
    }
    return super.groupBy([], x => x);
  }
}
