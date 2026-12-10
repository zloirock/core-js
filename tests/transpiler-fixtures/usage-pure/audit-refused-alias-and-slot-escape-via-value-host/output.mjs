import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// A value-consuming assignment host (`const v = ({ groupBy: vg } = (n, M))`) over a refused
// constructor alias preserves its prefix read ahead of the identity guard (`_ref === _Map ? _Map$groupBy
// : _ref.groupBy`) and returns the RHS value `_ref` as the sequence tail.
let n = 0;
let vg;
export const viaValueHost = (() => {
  var _ref;
  let M;
  if (n === 0) M = _Map;
  const v = (vg = (_ref = (n, M), _ref === _Map ? _Map$groupBy : _ref.groupBy), _ref);
  return [typeof vg, v === M];
})();