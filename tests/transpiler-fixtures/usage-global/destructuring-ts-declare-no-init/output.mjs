import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
import "core-js/modules/es.string.at";
// Ambient tuple destructuring narrows `a` to number (`.includes(1)` injects nothing) and `b` to string (`.at(0)` injects only `es.string.at`).
declare const [a, b]: [number, string];
a.toFixed(2);
// @ts-expect-error negative probe asserting narrowed number omits array/string .includes
a.includes(1);
b.repeat(3);
b.at(0);