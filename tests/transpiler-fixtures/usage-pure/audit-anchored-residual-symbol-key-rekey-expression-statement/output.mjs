import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Map from "@core-js/pure/actual/map/constructor";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// A computed well-known `Symbol.iterator` key in an anchored residual re-keys to its ponyfill entry
// alongside the sibling static extraction.
const _ref = {
  Map: _Map,
  Object: {
    fromEntries: _Object$fromEntries
  }
};
const a = _getIteratorMethod(_ref.Map);
const {
  Object: {
    fromEntries: fe
  }
} = _ref;
a;
fe(x);