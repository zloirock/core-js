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
