import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `String#indexOf()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
'hello'.indexOf('l').toFixed(2);
'hello'.indexOf('l').at(0);