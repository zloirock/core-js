import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Tuple destructuring reassignment narrows per slot (0 -> string, 1 -> number[]).
// Distinct multi-family `.at` and `.includes` keep both slots observable without union fallback.
declare const data: [string, number[]];
let head, tail;
[head, tail] = data;
head.at(0);
tail.includes(1);