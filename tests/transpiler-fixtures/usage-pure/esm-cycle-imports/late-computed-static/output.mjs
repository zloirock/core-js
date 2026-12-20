import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// Read the late Map binding before evaluating the key. An undefined default still runs
// mark before throwing. Once initialized, the narrow entry needs a separate groupBy.
import './back.mjs';
import C from '@core-js/pure/actual/map/constructor';
export function read(mark) {
  var _ref;
  return _ref = C, mark(), {} = _ref, _Map$groupBy;
}