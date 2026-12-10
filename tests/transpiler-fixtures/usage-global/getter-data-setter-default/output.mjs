import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.push";
// A data property breaks a getter/setter pair, so the trailing setter reads undefined.
// Only the array default supplies `includes`; leaking the string getter would inject `es.string.includes`.
const log = [];
const box = {
  get toString() {
    return "ab";
  },
  toString: "c",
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