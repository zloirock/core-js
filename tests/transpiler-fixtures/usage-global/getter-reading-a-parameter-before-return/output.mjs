import "core-js/modules/es.string.at";
// The parameter can expose a getter or be null. The read before
// return must still run once, even when the return value is known.
export function read(box) {
  const {
    slot: {
      at
    }
  } = {
    get slot() {
      box.hit;
      return 'abc';
    }
  };
  return at;
}