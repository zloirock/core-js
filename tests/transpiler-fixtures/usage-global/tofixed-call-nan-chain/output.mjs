import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `NaN` narrows to number, so chained `.at(0)` injects no array/string polyfill.
NaN.toFixed(2);
NaN.at(0);