import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.self";
// Usage-global keeps sealed and unsealed optional-chain proxy-hop forms verbatim while injecting
// `globalThis`, `self`, and distinct static/instance polyfills reached past the erased hop.
let called;
export const callPastSeal = ((called = globalThis.window)?.self)(1);
let dotted;
export const dottedContinuation = (dotted = globalThis.window)?.self.Array.of(1).at(0);
let computed;
export const computedContinuation = (computed = globalThis.window)?.self["Array"].fromAsync([2]);