import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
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
export const result = (C === Array ? _Array$from : C.from.bind(C))([7]);
export const read = () => (C === Array ? _Array$of : C.of.bind(C))(7);