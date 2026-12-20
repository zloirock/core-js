import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The default installs an array as the prototype. The explicit argument
// has its own string property instead. Both reads of at need a polyfill.
function read({
  __proto__: {
    at
  }
} = {
  __proto__: [7]
}) {
  return at;
}
use(read().call([7], 0), read({
  ['__proto__']: 'hello'
}).call('hello', 0));