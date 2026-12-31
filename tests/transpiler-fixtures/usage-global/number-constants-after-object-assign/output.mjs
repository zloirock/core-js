import "core-js/modules/es.object.assign";
import "core-js/modules/es.number.constructor";
import "core-js/modules/es.number.epsilon";
import "core-js/modules/es.number.max-safe-integer";
import "core-js/modules/es.number.min-safe-integer";
// Build must terminate when Number constants are mutated via Object.assign: usage-global injects
// Object.assign, Number constructor and all three Number constant modules.
export function install(value) {
  Object.assign(Number, {
    EPSILON: value,
    MAX_SAFE_INTEGER: value,
    MIN_SAFE_INTEGER: value
  });
}
export function read() {
  return [Number.EPSILON, Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER];
}