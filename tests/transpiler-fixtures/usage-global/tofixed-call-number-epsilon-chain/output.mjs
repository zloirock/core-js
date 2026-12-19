import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.epsilon";
import "core-js/modules/es.number.to-fixed";
// `Number.EPSILON` narrows to number, so chained `.at(0)` injects no array/string polyfill.
Number.EPSILON.toFixed(20);
Number.EPSILON.at(0);