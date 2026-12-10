import _Array$from from "@core-js/pure/actual/array/from";
import _Set from "@core-js/pure/actual/set";
// Sibling declarator (`sib = Set`) beside a nested-proxy destructure (`{ Array: { from } } =
// globalThis`): the first declarator substitutes `_Set` and the second replaces its RHS with a
// mirrored literal without overlapping edits.
const sib = _Set,
  {
    Array: {
      from
    }
  } = {
    Array: {
      from: _Array$from
    }
  };
console.log(sib, from);