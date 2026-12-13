// `await Promise<object>` unwraps to non-primitive `object`, so `Object.freeze` skips the ES6 primitive-safe polyfill.
async function foo(p: Promise<object>) {
  Object.freeze(await p);
}
