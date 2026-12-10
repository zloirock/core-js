// Two distinct non-dependency Promise statics (`try` and `allSettled`) via `super` keep both calls observable.
class A extends Promise { static f() { return super.try(() => 1); } static g() { return super.allSettled([]); } }
