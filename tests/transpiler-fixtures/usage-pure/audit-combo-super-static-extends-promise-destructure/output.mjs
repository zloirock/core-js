import _Promise from "@core-js/pure/actual/promise/constructor";
// In a static method of `class D extends Promise`, `super.constructor` is `Function` (not `Promise`),
// which has no `.try` static; leaving `{ try: t } = super.constructor` raw while polyfilling `extends _Promise` is required.
class D extends _Promise {
  static run() {
    const {
      try: t
    } = super.constructor;
    t?.(() => 1);
  }
}