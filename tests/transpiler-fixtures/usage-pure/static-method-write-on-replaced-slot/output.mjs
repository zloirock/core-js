import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// The method is installed on a local replacement. The independent Object.groupBy still needs its own import.
const box = {
  C: Object
};
const custom = {};
box.C = custom;
box.C.groupBy = () => 13;
export const result = [_Object$groupBy([3], Boolean).true[0], custom.groupBy()];