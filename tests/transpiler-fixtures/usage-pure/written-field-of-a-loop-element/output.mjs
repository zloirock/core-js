import _Map from "@core-js/pure/actual/map";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
// The loop can read either the original Map or a replacement written to its indexed field.
// Guard the static call in pure. A for-in head has no element to follow: the length belongs
// to the string key.
export function group(flag, other, items, pick) {
  for (const box of [[{
    C: _Map
  }]]) {
    var _ref;
    if (flag) box[0].C = other;
    use((_ref = box[0].C, _ref === _Map ? _Map$groupBy(items, pick) : _ref.groupBy(items, pick)));
  }
}
export function lengths(object) {
  for (var {
    length: size
  } in object) use(_toFixedMaybeNumber(size).call(size, 2));
}