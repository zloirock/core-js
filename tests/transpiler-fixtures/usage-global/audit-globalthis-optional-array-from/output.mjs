import "core-js/modules/es.object.keys";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.self";
// Proxy-global static calls through optional chains inject their global polyfills
// (`es.array.from`, `es.object.keys`, `es.promise.resolve`) while keeping the chains verbatim.
globalThis?.Array?.from([1]);
globalThis?.Object.keys("abc");
self?.Promise?.resolve(1);