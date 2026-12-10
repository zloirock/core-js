// Pristine Object.prototype methods are Function values on an ordinary literal.
// Nested multi-family instance reads (`at`, `includes`, `entries`) must not inject polyfills.
use(({}).toString.at);
const box = {};
use(box.hasOwnProperty.includes);
const {
  valueOf: {
    entries
  }
} = {};
use(entries);
