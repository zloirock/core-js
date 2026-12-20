import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `Atomics.notify()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
Atomics.notify(arr, 0).toFixed(2);
Atomics.notify(arr, 0).at(0);