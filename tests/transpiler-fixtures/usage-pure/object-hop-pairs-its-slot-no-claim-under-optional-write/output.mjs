import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map";
// A null receiver skips the key; an unknown receiver can select the pure Map by running it.
const other = {};
const maybeNull = null;
let underOptional = other;
maybeNull?.[underOptional = _globalThis];
const {
  w: {
    Map: noClaimUnderOptionalWrite
  }
} = {
  w: underOptional
};
export default [noClaimUnderOptionalWrite];

// An unknown receiver can run the key. Select the pure constructor only if the write ran.
export function fromOptionalInput(input) {
  let held = other;
  input?.[held = _globalThis];
  ({
    w: held
  });
  const C = held === _globalThis ? _Map : held.Map;
  return C;
}