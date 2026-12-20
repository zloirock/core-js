import _globalThis from "@core-js/pure/actual/global-this";
// These targets already provide Object.values. The conditional write
// does not require a static comparison at the computed target.
let g;
try {
  g = _globalThis;
} catch {}
({
  Object: {
    values: o[k]
  }
} = g);