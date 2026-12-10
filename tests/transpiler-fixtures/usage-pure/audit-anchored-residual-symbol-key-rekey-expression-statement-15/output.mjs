import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Set from "@core-js/pure/actual/set/constructor";
import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
// Assignment-form destructuring with a static property and computed `Symbol.asyncIterator` key
// re-keys both slots cleanly in the anchored residual.
let f2, g2;
({
  Object: {
    fromEntries: g2
  },
  Set: {
    [_Symbol$asyncIterator]: f2
  }
} = {
  Object: {
    fromEntries: _Object$fromEntries
  },
  Set: _Set
});
g2(v);
f2;