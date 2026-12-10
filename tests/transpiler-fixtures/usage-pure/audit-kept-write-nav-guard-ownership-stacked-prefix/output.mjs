import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
import _self from "@core-js/pure/actual/self";
// A proxy navigation whose value is stored keeps the guard required by that value. Its constructor, static or instance
// continuation belongs inside the guarded branch.
let stacked;
// a STACKED unresolvable prefix under its own `?.` probes: every hop past the backed `.self`
// is a realm self-reference the fold takes whole - the store holds the always-defined leaf
export const stackedPrefix = (stacked = _self, _Number$MAX_SAFE_INTEGER);
export { stacked };