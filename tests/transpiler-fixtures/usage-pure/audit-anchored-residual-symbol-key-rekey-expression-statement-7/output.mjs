import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Map from "@core-js/pure/actual/map";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Symbol from "@core-js/pure/actual/symbol/constructor";
// An aliased `Symbol` (`const Sym = Symbol`) key in an anchored residual folds to the dedicated
// well-known symbol entry alongside the sibling static extraction.
const Sym = _Symbol;
const _ref = {
  Map: _Map,
  Object: {
    fromEntries: _Object$fromEntries
  }
};
const aliased = _getIteratorMethod(_ref.Map);
const {
  Object: {
    fromEntries: fe6
  }
} = _ref;
aliased;
fe6(u1);