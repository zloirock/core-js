// Type alias `Config = object` narrows to non-primitive `object`, so `Object.freeze` skips the ES6 primitive-safe polyfill.
type Config = object;
function foo(x: Config) {
  Object.freeze(x);
}
