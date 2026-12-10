// SE-prefixed computed keys folding to known statics on static `this`, `super`, and bare globals
// preserve trailing instance polyfill detection on each branch; distinct tails keep both branches
// observable while native-only `Array.isArray` injects nothing.
let viaThis = 0;
let viaSuper = 0;
let viaGlobal = 0;
class C extends Array {
  static thisForm() {
    return this[(viaThis++, 'from')]?.([1, 2]).flat().at(0);
  }
  static superForm() {
    return super[(viaSuper++, 'of')]?.(1, 2).toReversed().findLast(Boolean);
  }
}
export const fromGlobal = Object[(viaGlobal++, 'entries')]?.({ a: 1 });
export const guarded = Array[(0, 'isArray')]?.([1]);
export const r = [C.thisForm(), C.superForm()];
