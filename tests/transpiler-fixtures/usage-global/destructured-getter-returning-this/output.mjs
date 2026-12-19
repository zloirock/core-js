import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The getter returns its own object. Reading the instance method must keep
// that receiver even when the caller has a different this.
export function read() {
  const {
    slot: {
      at
    }
  } = {
    at: 42,
    get slot() {
      return this;
    }
  };
  return at;
}