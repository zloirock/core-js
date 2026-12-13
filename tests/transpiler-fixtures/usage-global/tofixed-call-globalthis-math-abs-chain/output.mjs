import "core-js/modules/es.string.repeat";
import "core-js/modules/es.global-this";
import "core-js/modules/es.number.to-fixed";
// `globalThis.Math.abs()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
globalThis.Math.abs(-1).toFixed(2);
globalThis.Math.abs(-1).at(0);