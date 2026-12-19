import "core-js/modules/es.string.repeat";
import "core-js/modules/es.global-this";
import "core-js/modules/es.number.to-fixed";
// `globalThis.NaN` narrows to number, so chained `.at(0)` injects no array/string polyfill.
globalThis.NaN.toFixed(2);
globalThis.NaN.at(0);