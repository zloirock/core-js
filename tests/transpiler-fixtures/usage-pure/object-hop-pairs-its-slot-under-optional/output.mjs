import _globalThis from "@core-js/pure/actual/global-this";
// Replacing `globalThis.window` breaks realm equivalence across `globalThis` and `window`, so the
// leaf below the mutated alias stays native.
const other = {};
_globalThis.window = {
  Map: other
};
let mutatedAlias = _globalThis;
mutatedAlias = window;
const {
  w: {
    Map: viaMutatedAlias
  }
} = {
  w: mutatedAlias
};
export default [viaMutatedAlias];