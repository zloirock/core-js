import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.try";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.global-this";
import "core-js/modules/es.math.trunc";
import "core-js/modules/es.string.iterator";
// Each claim nested in a foreign optional chain injects its own distinct module (`Array.from`,
// `Array.of`, `Promise.try`, `Object.entries`, `Math.trunc`, `Array.flat`, `Array.fromAsync`).
const r1 = host?.fn(Array?.from([1]));
const r2 = host?.wrap[Array?.of(2).length];
const r3 = host?.a.b(Promise?.try(() => 3));
const r4 = host?.fn?.(Object?.entries);
const r5 = globalThis.window?.Math.trunc(4.5);
const r6 = list.flat?.(1);
const r7 = globalThis.window?.Array.fromAsync([4]);
console.log(r1, r2, r3, r4, r5, r6, r7);