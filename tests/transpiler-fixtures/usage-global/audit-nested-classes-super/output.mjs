import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Nested classes resolve `super.<static>` against the nearest enclosing superclass: inner `B`
// injects `es.object.from-entries` and outer `A` injects `es.map.group-by`.
class A extends Map {
  static f() {
    class B extends Object {
      static g() {
        return super.fromEntries([]);
      }
    }
    return super.groupBy([], x => x);
  }
}