import _Array$from from "@core-js/pure/actual/array/from";
// Replacing a slot of the rest copy changes only that copy. The later
// method write belongs to the replacement, while Array.from stays available.
const source = {
  C: Array
};
const {
  ...copy
} = source;
(copy as any).C! = other;
copy.C.from = replacement;
export const result = _Array$from([1]);