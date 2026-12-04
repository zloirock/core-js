// The iterator lookup reads Array off the self ponyfill when the destructuring receiver crosses the self hop.
const { [Symbol.iterator]: it, from } = globalThis.self.Array;
it;
from([1]);
export { it, from };
