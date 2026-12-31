// A constructor imported after another dependency can be read during a cycle.
// Preserve the writable target and evaluate its key once. A standalone static
// import cannot replace the slot that the fallback must fill.
import './dep';
import M from '@core-js/pure/actual/map/constructor';

function key() {
  log();
  return 'groupBy';
}

export function install(fallback) {
  M[key()] ??= fallback;
}
