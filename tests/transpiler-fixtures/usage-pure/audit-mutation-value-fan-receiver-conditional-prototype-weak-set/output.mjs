import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
import _WeakSet from "@core-js/pure/actual/weak-set/constructor";
// An effectful ternary selecting pristine proxy roots folds onto the ponyfill constructor while
// keeping the test side effect, so `new WeakSet()` shares the same ponyfill binding.
let ticks = 0;
(ticks++ ? _globalThis : _self, _WeakSet).prototype;
const r6 = new _WeakSet();
export { r6, ticks };