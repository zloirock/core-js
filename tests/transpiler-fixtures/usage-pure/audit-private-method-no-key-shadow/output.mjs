import _at from "@core-js/pure/actual/instance/at";
// `#at()` is a private method and cannot shadow inherited public `Array.prototype.at`.
// Calling `this.at(0)` on an `Array` subclass distinguishes `#at()` (still polyfilled)
// from a public `at()` method (which shadows `this.at(0)` and suppresses the polyfill).
class Wrapper extends Array {
  #at() {
    return 'private';
  }
  first() {
    return _at(this).call(this, 0);
  }
}
export { Wrapper };