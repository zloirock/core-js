import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
// `await Promise<object>` unwraps to non-primitive `object`, so `Object.freeze` skips the ES6 primitive-safe polyfill.
async function foo(p: Promise<object>) {
  Object.freeze(await p);
}