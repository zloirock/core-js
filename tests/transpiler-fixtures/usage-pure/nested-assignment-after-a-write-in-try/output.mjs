import _Array$from from "@core-js/pure/actual/array/from";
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
export const read = () => (C === Array ? _Array$from : C.from.bind(C))([7]);