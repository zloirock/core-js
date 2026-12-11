import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeArray$of = (_globalThis.Array || {}).of;
// a member DECORATOR expression evaluates at class-definition time in the OUTER scope, so its
// `this` is NOT the class - `@(this.from([1]))` must NOT be attributed to `C extends Array` and
// rewritten to `_Array$from` (that miscompiles, discarding the outer `this`). a `this.X` read in
// the method BODY, by contrast, IS the class and narrows correctly. distinct statics (from vs of)
// show which `this` resolved: only the body `this.of` becomes a polyfill.
class C extends Array {
  @(this.from([1]))
  static foo() {}
  static bar() {
    var _ref;
    return _Array$of.call.call((_ref = this.of) === _nativeArray$of && (_ref !== void 0 || typeof this === "function") ? _Array$of : _ref, this, 2);
  }
}
export { C };