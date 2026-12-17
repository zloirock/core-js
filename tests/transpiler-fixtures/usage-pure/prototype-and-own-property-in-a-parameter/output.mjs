import _at from "@core-js/pure/actual/instance/at";
// The default installs an array as the prototype. The explicit argument
// has its own string property instead. Both reads of at need a polyfill.
function read(_ref = {
  __proto__: [7]
}) {
  let at = _at(_ref.__proto__);
  return at;
}
use(read().call([7], 0), read({
  ['__proto__']: 'hello'
}).call('hello', 0));