import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// A write through the original holder changes the constructor seen
// inside the nested pattern. Keep its own method on the replacement.
const slot = {
  type: Array
};
const source = {
  slot
};
slot.type = {
  from() {
    return 42;
  },
  of() {
    return 73;
  }
};
let C;
try {
  ({
    slot: {
      type: C
    }
  } = source);
} finally {}
export const result = C.from([7]);
export const read = () => C.of(7);