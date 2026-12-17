import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Only the getter has the home object needed for this super read.
// Moving its return into the enclosing function would be invalid.
export function read(proto) {
  const {
    slot: {
      at
    }
  } = {
    __proto__: proto,
    get slot() {
      return super.x;
    }
  };
  return at;
}