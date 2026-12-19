import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.constructor";
import "core-js/modules/es.number.to-fixed";
// `Number(x)` narrows to number, so `.toFixed(2)` injects `es.number.to-fixed` and `.at(0)` injects no array/string polyfill.
Number(x).toFixed(2);
Number(x).at(0);