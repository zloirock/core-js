import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
// A selection this build decides is the operand it yields, held or read in place: a presence test
// the build always answers picks its arm, and a served static left of `||` is the callee.
function toArray(value) {
  return value;
}
export function ternary() {
  const value = typeof Promise != 'undefined' ? 'abc' : [1];
  return value.at(0);
}
export function callee(source) {
  return (Array.from || toArray)(source).includes(1);
}