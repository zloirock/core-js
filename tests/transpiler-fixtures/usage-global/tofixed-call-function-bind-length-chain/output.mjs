import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `Function#bind().length` narrows to number, so chained `.at(0)` injects no array/string polyfill.
(function () {}).bind(null).length.toFixed(2);
(function () {}).bind(null).length.at(0);