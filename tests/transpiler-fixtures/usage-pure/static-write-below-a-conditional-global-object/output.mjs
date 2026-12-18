import _globalThis from "@core-js/pure/actual/global-this";
// The fallback applies to the global object before selecting Array.
// Its replacement method must survive nested destructuring.
(function (root) {
  (root || {}).Array.from = () => [99];
})(_globalThis);
let g;
try {
  g = _globalThis;
} catch {/* empty */}
const {
  Array: {
    from
  }
} = g;
export const r = from([7]);