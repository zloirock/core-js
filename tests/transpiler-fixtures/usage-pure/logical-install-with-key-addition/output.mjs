import _globalThis from "@core-js/pure/actual/global-this";
// A late constructor import must keep the method installed through addition.
// On a global receiver the suffix call must survive even in a conditional key.
import './dep';
import M from '@core-js/pure/actual/map/constructor';
function suffix() {
  log();
  return 'By';
}
export function install(fallback) {
  M['group' + suffix()] ||= fallback;
}
export function read(xs, f) {
  return M.groupBy(xs, f);
}
function tail() {
  log();
  return 'ray';
}
export function copy(xs, flag) {
  return _globalThis[flag ? 'Ar' + tail() : 'Array'].from(xs);
}