import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.apply";
import "core-js/modules/es.reflect.set";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// A saved Reflect.apply replaces the Array predicate. A passing value may now need String.prototype.includes.
const install = Reflect.apply.bind(null, Reflect.set, null);
install([Array, 'isArray', value => typeof value === 'string']);
function read(value) {
  return Array.isArray(value) && value.includes('ab');
}
export const result = read('cab');