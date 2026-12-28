import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// One call hands `pick` the global object and the other an object whose `Array` member is an
// array. A member named like a global does not settle what it holds: the modules of `flat` are
// added beside those of `Array.from`.
function pick(value) {
  return value === globalThis ? value.Array.from([2])[0] : value.Array.flat()[0];
}
export const pair = [pick(globalThis), pick({
  Array: [[1]]
})];