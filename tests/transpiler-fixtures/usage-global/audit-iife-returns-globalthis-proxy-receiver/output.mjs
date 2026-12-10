import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.global-this";
// IIFE returning `globalThis` as proxy-global receiver injects `es.global-this` and
// `es.promise.resolve` while keeping the expression verbatim in usage-global.
(() => {
  return globalThis;
})().Promise.resolve(1);