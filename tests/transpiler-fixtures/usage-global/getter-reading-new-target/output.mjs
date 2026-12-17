import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Even in a constructor, new.target is undefined inside the getter.
// Moving the read to the constructor would skip the array fallback.
export function Holder() {
  const {
    slot: {
      at
    }
  } = {
    get slot() {
      return new.target || [];
    }
  };
  this.method = at;
}