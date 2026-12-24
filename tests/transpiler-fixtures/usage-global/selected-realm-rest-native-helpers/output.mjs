import "core-js/modules/es.array.from-async";
// Chrome 130 needs only the Array.fromAsync polyfill. Capturing the computed
// key and copying the remaining properties can use native Reflect and Object methods.
const {
  Array: {
    fromAsync
  },
  [key]: value,
  ...rest
} = flag ? globalThis : user;
use(fromAsync, value, rest);