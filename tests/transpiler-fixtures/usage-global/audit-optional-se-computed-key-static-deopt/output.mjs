import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.to-reversed";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
// SE-prefixed computed keys folding to known statics on static `this`, `super`, and bare globals
// preserve trailing instance polyfill detection on each branch; distinct tails keep both branches
// observable while native-only `Array.isArray` injects nothing.
let viaThis = 0;
let viaSuper = 0;
let viaGlobal = 0;
class C extends Array {
  static thisForm() {
    return this[viaThis++, 'from']?.([1, 2]).flat().at(0);
  }
  static superForm() {
    return super[viaSuper++, 'of']?.(1, 2).toReversed().findLast(Boolean);
  }
}
export const fromGlobal = Object[viaGlobal++, 'entries']?.({
  a: 1
});
export const guarded = Array[0, 'isArray']?.([1]);
export const r = [C.thisForm(), C.superForm()];