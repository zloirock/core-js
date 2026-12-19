// Constrained `T extends object` narrows to non-primitive `object`, so `Object.freeze` skips the ES6 primitive-safe polyfill.
function foo<T extends object>(x: T) {
  Object.freeze(x);
}
