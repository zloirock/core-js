import _Promise$all from "@core-js/pure/actual/promise/all";
import _Promise from "@core-js/pure/actual/promise/constructor";
import _Promise$reject from "@core-js/pure/actual/promise/reject";
// Inline-call resolution across nested call shapes:
// 1) double-IIFE `(() => () => Promise)()` returns a function, not Promise -> `.resolve` stays native;
// 2) `(() => Promise).call(null)` resolves to Promise -> `_Promise$reject` with preserved call;
// 3) chained const arrow aliases `outer = () => inner()` resolve through both hops -> `_Promise$all`.
const out1 = (() => () => _Promise)().resolve(1);
const out2 = ((() => _Promise).call(null), _Promise$reject)(2);
const inner = () => _Promise;
const outer = () => inner();
const out3 = _Promise$all([1]);
export { out1, out2, out3 };