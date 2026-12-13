import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `Date#getTime()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new Date().getTime().toFixed(2);
new Date().getTime().at(0);