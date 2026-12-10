import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
// Legacy (Stage 1) class and parameter decorators parsed via `decorators-legacy`: plugin preserves
// the legacy decorator syntax while polyfilling `.flat()` inside the method normally.
function logged(target: any, _key?: any, _index?: any) {
  return target;
}
@logged
class Items {
  flatten(@logged
  arr: number[][]) {
    return _flatMaybeArray(arr).call(arr);
  }
}
new Items().flatten([[1], [2]]);