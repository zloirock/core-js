// Nested instance leaves share a captured receiver `_ref` with their remaining properties across
// statement hosts: an export splits into local declarators plus `export { ... }`, a bodyless
// `if` and a `for` head stay single `var` declarations with comma declarators (no block wrap),
// and shared declarations preserve leading and trailing neighbor declarators.
const box = { y: [1, [2]] };
function effect() { return 1; }
export const { y: { at: exported, other: exportedOther } } = box;
const bodyless = (function () {
  if (box) var { y: { at, other } } = box;
  return [at, other];
})();
const loopHead = (function () {
  for (var { y: { at, other } } = box, i = 0; i < 1; i++);
  return [at, other];
})();
const sharedDeclaration = (function () {
  var z = 1, { y: { at, other } } = box;
  return [z, at, other];
})();
const middleDeclarator = (function () {
  var z = 1, { y: { at, other } } = box, zTail = 2;
  return [z, at, other, zTail];
})();
export { bodyless, loopHead, sharedDeclaration, middleDeclarator };
