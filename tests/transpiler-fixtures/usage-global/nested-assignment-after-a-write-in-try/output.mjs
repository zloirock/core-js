import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The write in finally reads the updated slot through its holder.
// A previous assignment inside try must not revive the initial Array.
const slot = {
  type: Array
};
const source = {
  slot
};
slot.type = {
  from() {
    return 42;
  }
};
let C;
try {
  C = source;
} finally {
  ({
    slot: {
      type: C
    }
  } = source);
}
export const read = () => C.from([7]);