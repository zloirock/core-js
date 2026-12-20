import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `String#length` narrows to number, so chained `.at(0)` injects no array/string polyfill.
"hello".length.toFixed(2);
"hello".length.at(0);