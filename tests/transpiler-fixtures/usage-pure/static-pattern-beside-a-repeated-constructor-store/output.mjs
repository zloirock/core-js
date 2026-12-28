import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeglobalThis$Array = _globalThis.Array;
var _nativeArray$of = (_globalThis.Array || {}).of;
var _globalThis$ArrayWritten;
// An exported writer can replace Array between two calls, so a static read needs a guard on the constructor.
// The saved constructor can also receive its own method through another holder, so that guard compares the
// method too. A pattern on the bare Array checks the constructor alone.
const Saved = Array;
export function bare(x) {
  const _ref = Array,
    from = _ref != null && _ref === _nativeglobalThis$Array ? _Array$from : _ref.from;
  return from(x);
}
export function saved(x) {
  const {} = Saved,
    of = Saved != null && (!_globalThis$ArrayWritten || Saved === _nativeglobalThis$Array) && Saved.of === _nativeArray$of ? _Array$of : Saved.of;
  return of(x);
}
export function patch(v) {
  _globalThis.Array = v, _globalThis$ArrayWritten = true;
}