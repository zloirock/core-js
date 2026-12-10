// IIFE returning `globalThis` as proxy-global receiver injects `es.global-this` and
// `es.promise.resolve` while keeping the expression verbatim in usage-global.
(() => { return globalThis; })().Promise.resolve(1);
