import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Shadowed `undefined` keeps its array slot (`es.array.at` only), whereas genuine `undefined`
// triggers the string default (`es.string.includes` only).
export function shadowed() {
  const undefined = [1, 2];
  const {
    slot = "str"
  } = {
    slot: undefined
  };
  return slot.at(0);
}
export function genuine() {
  const {
    slot = "str"
  } = {
    slot: undefined
  };
  return slot.includes("a");
}