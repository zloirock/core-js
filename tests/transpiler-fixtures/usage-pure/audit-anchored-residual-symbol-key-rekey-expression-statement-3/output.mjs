import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Set from "@core-js/pure/actual/set/constructor";
import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
// A computed `Symbol.asyncIterator` key in an anchored residual re-keys to its ponyfill entry
// alongside the sibling static extraction.
const {
  Set: {
    [_Symbol$asyncIterator]: b
  },
  Object: {
    fromEntries: fe2
  }
} = {
  Set: _Set,
  Object: {
    fromEntries: _Object$fromEntries
  }
};
b;
fe2(y);