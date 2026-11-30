import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.set";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// A bound setter makes Object.keys return a string, so includes must cover strings.
const set = Reflect.set.bind(null, Object);
set('keys', () => 'cab');
export const result = Object.keys({}).includes('ab');