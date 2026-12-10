import _Array$from from "@core-js/pure/actual/array/from";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// 3-deep nested destructuring assignment via `self` hop (`globalThis.self.X.Y`): keeps the
// assignment pattern and replaces the RHS with a mirrored `{ self: { Array: ..., Object: ... } }`.
let from, fromEntries;
({
  self: {
    Array: {
      from
    },
    Object: {
      fromEntries
    }
  }
} = {
  self: {
    Array: {
      from: _Array$from
    },
    Object: {
      fromEntries: _Object$fromEntries
    }
  }
});