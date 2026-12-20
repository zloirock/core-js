import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.get-own-property-descriptor";
import "core-js/modules/es.object.get-prototype-of";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.push";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// fixture-size: 32 -- The getter installs an iterator return accessor during the same parameter read. Installation, read and restoration must share one input to test that order.
// A visible late return accessor keeps IteratorClose around native reads; `of` and `'fromAsync'` stay unmasked.
const events = [];
const rawArray = Function('return Array')();
const iteratorPrototype = Object.getPrototypeOf([][Symbol.iterator]());
const previousReturn = Object.getOwnPropertyDescriptor(iteratorPrototype, 'return');
const previousSibling = Object.getOwnPropertyDescriptor(rawArray, 'fc551ParameterSibling');
Object.defineProperty(rawArray, 'fc551ParameterSibling', {
  configurable: true,
  get() {
    events.push('sibling');
    Object.defineProperty(Object.getPrototypeOf([][Symbol.iterator]()), 'return', {
      configurable: true,
      get() {
        events.push('return');
        return function () {
          events.push('close');
          return {
            done: true
          };
        };
      }
    });
    return 17;
  }
});
function read([{
  of,
  [(events.push('key'), 'fromAsync')]: fromAsync,
  length,
  fc551ParameterSibling: sibling
}] = [Array]) {
  return [of(3)[0], fromAsync([4]), length, sibling];
}
let result;
try {
  result = read();
} finally {
  if (previousReturn) Object.defineProperty(iteratorPrototype, 'return', previousReturn);else delete iteratorPrototype.return;
  if (previousSibling) Object.defineProperty(rawArray, 'fc551ParameterSibling', previousSibling);else delete rawArray.fc551ParameterSibling;
}
export { result, events };