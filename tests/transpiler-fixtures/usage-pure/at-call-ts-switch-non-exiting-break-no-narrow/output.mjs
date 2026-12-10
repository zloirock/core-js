import _at from "@core-js/pure/actual/instance/at";
// A switch with an exiting `default: return` still falls through after `break` cases,
// so the guard does not unconditionally exit and `x.at(0)` stays generic `_at`.
declare const k: number;
function f(x: string[] | string) {
  if (typeof x === 'string') {
    switch (k) {
      case 1:
      case 2:
        break;
      default:
        return;
    }
  }
  return _at(x).call(x, 0);
}
export { f };