import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// Negative numeric literal type `-42` narrows to number, so `.toFixed(2)` injects `es.number.to-fixed` and `.at(0)` injects no array/string polyfill.
(x as -42).toFixed(2);
// @ts-expect-error negative probe asserting narrowed number omits array/string .at
(x as -42).at(0);