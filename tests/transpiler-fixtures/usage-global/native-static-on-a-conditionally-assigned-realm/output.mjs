import "core-js/modules/es.global-this";
// These targets already provide Object.values. The conditional write
// does not require a static comparison at the computed target.
let g;
try {
  g = globalThis;
} catch {}
({
  Object: {
    values: o[k]
  }
} = g);