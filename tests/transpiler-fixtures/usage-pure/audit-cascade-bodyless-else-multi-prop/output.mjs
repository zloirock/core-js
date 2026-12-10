import _Array$from from "@core-js/pure/actual/array/from";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// Nested proxy destructuring assignment with multiple polyfilled statics in an unbraced `else` branch
// stays a single assignment expression over a synthetic mirror object inside the branch.
let from, fromEntries;
if (cond) noop();else ({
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