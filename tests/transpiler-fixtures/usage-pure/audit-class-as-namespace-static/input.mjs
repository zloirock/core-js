// Static fields aliasing globals resolve through the class namespace chain:
// `extends Box.MyPromise` resolves to `Promise` and rewrites `super.try`.
class Box {
  static MyPromise = Promise;
}
class C extends Box.MyPromise {
  static run() {
    return super.try(() => 42);
  }
}
C.run();
