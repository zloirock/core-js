// A closed caller census supplies `globalThis` through a literal spine; `of` and computed
// `'fromAsync'` keep both static reads observable independently of array-pattern's `es.array.from`.
const events = [];
function read({ w: [{ Array: { of, [(events.push('key'), 'fromAsync')]: fromAsync, length } }] }) {
  return [of(4)[0], fromAsync([5]), length];
}
use(read({ w: [globalThis] }), events);
