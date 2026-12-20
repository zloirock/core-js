// The fallback applies to the global object before selecting Array.
// Its replacement method must survive nested destructuring.
(function (root) {
  (root || {}).Array.from = () => [99];
})(globalThis);
let g;
try {
  g = globalThis;
} catch { /* empty */ }
const { Array: { from } } = g;
export const r = from([7]);
