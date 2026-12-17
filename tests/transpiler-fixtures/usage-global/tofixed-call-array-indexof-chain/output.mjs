import "core-js/modules/es.string.repeat";
import "core-js/modules/es.array.index-of";
import "core-js/modules/es.number.to-fixed";
// `Array#indexOf()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
[1, 2, 3].indexOf(2).toFixed(2);
[1, 2, 3].indexOf(2).at(0);