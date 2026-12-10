import _Array$from from "@core-js/pure/actual/array/from";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// Nested proxy destructuring assignment with two outer props and no rest spread: keeps the
// assignment pattern and replaces the RHS with a mirrored `{ Array: ..., Object: ... }` literal.
let from, fromEntries;
({
  Array: {
    from
  },
  Object: {
    fromEntries
  }
} = {
  Array: {
    from: _Array$from
  },
  Object: {
    fromEntries: _Object$fromEntries
  }
});