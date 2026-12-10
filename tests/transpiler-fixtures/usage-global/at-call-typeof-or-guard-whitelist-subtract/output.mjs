import "core-js/modules/es.string.at";
// Inner early return on `typeof x === 'object'` subtracts object/Array from the outer whitelist,
// leaving only `es.string.at` for `x.at(-1)`.
function foo(x) {
  if (typeof x === 'string' || typeof x === 'object') {
    if (typeof x === 'object') return;
    x.at(-1);
  }
}