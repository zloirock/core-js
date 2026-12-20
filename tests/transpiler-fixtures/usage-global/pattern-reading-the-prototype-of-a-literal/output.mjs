// The colon form sets no own property. A primitive prototype value is ignored,
// so reading the property cannot substitute that string.
const {
  __proto__: {
    at
  }
} = {
  __proto__: 'abc'
};
use(at);