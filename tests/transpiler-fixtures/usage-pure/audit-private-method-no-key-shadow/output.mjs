import _at from "@core-js/pure/actual/instance/at";
// `#at()` is a private method on an `Array` subclass and cannot shadow public `Array.prototype.at`:
// `this.at(0)` still rewrites to `_at(this).call(this, 0)` (whereas a public `at()` method on the
// same class leaves `this.at(0)` untouched).
class MyArr extends Array {
  #at() {
    return 'private';
  }
  first() {
    return _at(this).call(this, 0);
  }
}
export { MyArr };