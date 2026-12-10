import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Map from "@core-js/pure/actual/map/constructor";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// Ordering the static property before the computed `Symbol.iterator` property keeps both
// re-keyed extractions intact in the anchored residual.
const _ref = {
  Object: {
    fromEntries: _Object$fromEntries
  },
  Map: _Map
};
const {
  Object: {
    fromEntries: fe5
  }
} = _ref;
const e = _getIteratorMethod(_ref.Map);
fe5(w);
e;