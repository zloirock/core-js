// Inline-call resolution across nested call shapes:
// 1) double-IIFE `(() => () => Promise)()` returns a function, not Promise -> `.resolve` stays native;
// 2) `(() => Promise).call(null)` resolves to Promise -> `_Promise$reject` with preserved call;
// 3) chained const arrow aliases `outer = () => inner()` resolve through both hops -> `_Promise$all`.
const out1 = (() => () => Promise)().resolve(1);
const out2 = (() => Promise).call(null).reject(2);
const inner = () => Promise;
const outer = () => inner();
const out3 = outer().all([1]);
export { out1, out2, out3 };
