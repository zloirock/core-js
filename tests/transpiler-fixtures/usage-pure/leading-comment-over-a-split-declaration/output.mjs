import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _Object$entries from "@core-js/pure/actual/object/entries";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Object$keys from "@core-js/pure/actual/object/keys";
import _Object$values from "@core-js/pure/actual/object/values";
// A declaration extraction splits into several statements keeps its leading comment on the
// first of them - plain, exported (`export const { keys, entries }`), or multi-declarator; a
// trailing comment stays on its statement.
const of = _Array$of;
const from = _Array$from;
/** exported host */
export const keys = _Object$keys;
export const entries = _Object$entries;
/* multi-declarator host */
const fromEntries = _Object$fromEntries;
const other = 1;
const values = _Object$values; // trailing, not leading
console.log(of, from, keys, entries, fromEntries, other, values);