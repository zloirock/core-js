import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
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
  return globalThis[flag ? 'Ar' + tail() : 'Array'].from(xs);
}