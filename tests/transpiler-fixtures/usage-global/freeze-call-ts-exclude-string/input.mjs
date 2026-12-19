// `Exclude<object | string, string>` narrows to `object`, so `Object.freeze` skips the ES6 primitive-safe polyfill.
function foo(x: Exclude<object | string, string>) {
  Object.freeze(x);
}
