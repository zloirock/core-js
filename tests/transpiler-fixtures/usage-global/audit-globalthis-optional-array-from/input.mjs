// Proxy-global static calls through optional chains inject their global polyfills
// (`es.array.from`, `es.object.keys`, `es.promise.resolve`) while keeping the chains verbatim.
globalThis?.Array?.from([1]);
globalThis?.Object.keys("abc");
self?.Promise?.resolve(1);
