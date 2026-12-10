import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Map from "@core-js/pure/actual/map/constructor";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// A proxy-qualified `globalThis.Symbol.iterator` key in an anchored residual folds to the dedicated
// well-known symbol entry alongside the sibling static extraction.
const _ref = {
  Map: _Map,
  Object: {
    fromEntries: _Object$fromEntries
  }
};
const viaProxy = _getIteratorMethod(_ref.Map);
const {
  Object: {
    fromEntries: fe7
  }
} = _ref;
viaProxy;
fe7(u2);