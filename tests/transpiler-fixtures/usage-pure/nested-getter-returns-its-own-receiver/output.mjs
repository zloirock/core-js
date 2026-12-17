import _at from "@core-js/pure/actual/instance/at";
// The getter reads its own receiver below an outer data property.
// Keep this bound to the inner literal.
const {
    outer: {
      slot: _ref
    }
  } = {
    outer: {
      at: 42,
      get slot() {
        return this;
      }
    }
  },
  at = _at(_ref);
use(at);