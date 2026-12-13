import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `SharedArrayBuffer#slice().byteLength` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new SharedArrayBuffer(8).slice(0, 4).byteLength.toFixed(2);
new SharedArrayBuffer(8).slice(0, 4).byteLength.at(0);