import _Array$from from "@core-js/pure/actual/array/from";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// Loop body slot variant: nested-proxy destructure with multiple polyfillable props inside an
// unbraced `while` body keeps the pattern and replaces the RHS with a mirrored literal inside
// the loop body.
let probe = 0;
while (probe++ < 1) var {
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
};