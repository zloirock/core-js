import _globalThis from "@core-js/pure/actual/global-this";
import _Promise from "@core-js/pure/actual/promise";
// The key parameter always names Promise. Keep the write and the later
// call on the same constructor when extracting it across a try statement.
(function (root, key) {
  _Promise.try = () => 'user';
})(_globalThis, 'Promise');
let P;
try {
  P = _Promise;
} finally {/* empty */}
export const r = P.try(() => 7);