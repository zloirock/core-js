import "core-js/modules/es.string.repeat";
import "core-js/modules/es.global-this";
import "core-js/modules/es.number.to-fixed";
// `globalThis.Date.now()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
globalThis.Date.now().toFixed(2);
globalThis.Date.now().at(0);