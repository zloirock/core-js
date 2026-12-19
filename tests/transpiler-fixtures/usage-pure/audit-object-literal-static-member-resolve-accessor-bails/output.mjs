import _Array$from from "@core-js/pure/actual/array/from";
import _Iterator from "@core-js/pure/actual/iterator";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
import _Map from "@core-js/pure/actual/map";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Set from "@core-js/pure/actual/set";
// Dynamic literal slots (getter, unknown computed key, trailing spread) bail or guard at runtime.
export function accessorBails() {
  const ns = {
    get R() {
      return _Set;
    }
  };
  const {
    R: {
      union
    }
  } = ns;
  return union;
}
export function dynamicBails(o) {
  const ns = {
    P: Array,
    [o.k]: _Iterator
  };
  const {
      P: _ref
    } = ns,
    from = _ref === _Iterator ? _Iterator$from : _ref === Array ? _Array$from : _ref.from;
  return from([1, 2]);
}
export function spreadBails(extra) {
  const ns = {
    Q: _Map,
    ...extra
  };
  const {
      Q: _ref2
    } = ns,
    groupBy = _ref2 === _Map ? _Map$groupBy : _ref2.groupBy;
  return groupBy([], x => x);
}