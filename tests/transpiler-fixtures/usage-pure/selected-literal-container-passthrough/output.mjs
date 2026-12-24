import _Iterator from "@core-js/pure/actual/iterator/constructor";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
import _Set from "@core-js/pure/actual/set/constructor";
// Keep Iterator available inside the array passed to the partial receiver mirror.
// The constructor supplies from, and extra still reads its original value.
const {
  from,
  extra
} = flag ? function (_ref) {
  return {
    from: _Iterator$from,
    get extra() {
      return _ref.extra;
    }
  };
}([_Iterator][0]) : _Set;
use(from, extra);