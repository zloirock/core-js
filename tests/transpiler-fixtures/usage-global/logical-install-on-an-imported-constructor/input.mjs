// The call names groupBy and must run once. Read the installed method on
// the imported constructor. A separate static import would hide the write.
import M from '@core-js/pure/actual/map/constructor';

function key() {
  log();
  return 'groupBy';
}

export function install(fallback) {
  M[key()] ||= fallback;
}

export function read(xs, f) {
  return M.groupBy(xs, f);
}
