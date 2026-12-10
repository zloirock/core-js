// A declaration extraction splits into several statements keeps its leading comment on the
// first of them - plain, exported (`export const { keys, entries }`), or multi-declarator; a
// trailing comment stays on its statement.
const { of, from } = Array;
/** exported host */
export const { keys, entries } = Object;
/* multi-declarator host */
const { fromEntries } = Object, other = 1;
const { values } = Object; // trailing, not leading
console.log(of, from, keys, entries, fromEntries, other, values);
