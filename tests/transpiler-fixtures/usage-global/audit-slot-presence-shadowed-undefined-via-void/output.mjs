import "core-js/modules/es.string.at";
// `void 0` is always the real undefined, so `{ slot = "str" } = { slot: void 0 }` takes the
// string default and narrows `slot.at(0)` strictly to `es.string.at`.
export function viaVoid() {
  const {
    slot = "str"
  } = {
    slot: void 0
  };
  return slot.at(0);
}