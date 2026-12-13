import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.bold";
// Indexed tuple access narrows `MyTuple[1]` to number (`.includes(1)` injects nothing) and `MyTuple[0]` to string (`.at(0)` injects only `es.string.at`).
type MyTuple = [string, ...number[]];
declare const tuple: MyTuple;
const x: MyTuple[1] = tuple[1];
x.toFixed(2);
// @ts-expect-error negative probe asserting narrowed number omits array/string .includes
x.includes(1);
const y: MyTuple[0] = tuple[0];
y.bold();
y.at(0);