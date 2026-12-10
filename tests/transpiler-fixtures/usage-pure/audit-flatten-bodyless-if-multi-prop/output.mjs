import _Array$from from "@core-js/pure/actual/array/from";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// Nested-proxy destructure with multiple polyfillable props inside an unbraced `if` body:
// both emitters keep the pattern intact and replace the RHS with a mirrored literal, so the
// single `var` declaration stays gated inside the `if`.
if (cond) var {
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