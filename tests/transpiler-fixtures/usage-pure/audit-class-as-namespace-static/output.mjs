import _Promise from "@core-js/pure/actual/promise/constructor";
import _Promise$try from "@core-js/pure/actual/promise/try";
// Static fields aliasing globals resolve through the class namespace chain:
// `extends Box.MyPromise` resolves to `Promise` and rewrites `super.try`.
class Box {
  static MyPromise = _Promise;
}
class C extends Box.MyPromise {
  static run() {
    return _Promise$try.call(this, () => 42);
  }
}
C.run();