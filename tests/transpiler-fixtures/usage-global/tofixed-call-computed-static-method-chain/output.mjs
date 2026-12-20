import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// Computed `Math[method]()` with constant `"max"` narrows to number, so chained `.at(0)` injects no array/string polyfill.
const method = 'max';
Math[method](1, 2).toFixed(2);
Math[method](1, 2).at(0);