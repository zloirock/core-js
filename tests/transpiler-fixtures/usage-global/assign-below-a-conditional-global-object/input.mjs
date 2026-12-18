// Object.assign writes on the selected global object's constructor.
(function (root) {
  Object.assign((root || {}).Object, { values: () => [99] });
})(globalThis);
let o;
try {
  ({ Object: o } = globalThis);
} finally { /* empty */ }
export const r = o.values({ a: 7 });
