// Sibling declarator (`sib = Set`) beside a nested-proxy destructure (`{ Array: { from } } =
// globalThis`): the first declarator substitutes `_Set` and the second replaces its RHS with a
// mirrored literal without overlapping edits.
const sib = Set, { Array: { from } } = globalThis;
console.log(sib, from);
