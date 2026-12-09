import _Map from "@core-js/pure/actual/map";
// A nested realm destructure runs before the later static write and captures the pre-write value.
const {
  set: setAlias
} = _Map;
_Map.set = setPatch;
export const r9 = setAlias;