import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `Array#length` narrows to number: direct `.toFixed(2)` injects `es.number.to-fixed` and `.at(0)` injects no array/string polyfill.
[1, 2, 3].length.toFixed(2);
[1, 2, 3].length.at(0);