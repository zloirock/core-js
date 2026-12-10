import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Self-initialized `var a = a || []` narrows `.at` to Array and `var b = b || ""` narrows `.includes` to String.
var a = a || [];
var b = b || "";
a.at(0);
b.includes("x");