import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.push";
// A setter after a data property resets the slot to a setter-only descriptor (`undefined`).
// Only the array default supplies `includes`; leaking the string data property would inject `es.string.includes`.
const log = [];
const box = {
  toString: "ab",
  set toString(value) {}
};
const {
  toString: {
    includes
  } = (log.push("default"), [8, 9])
} = box;
const r = includes.call([8, 9], 9);
export { r };
export const effects = log;