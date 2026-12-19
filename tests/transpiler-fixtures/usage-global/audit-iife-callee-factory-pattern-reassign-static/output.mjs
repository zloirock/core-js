import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Factory `f` reassigned through a pattern LHS (`[f] = [() => Array]`) surfaces `Array.of`,
// observable independently of the array-pattern syntax's `es.array.from`.
let f = () => Object;
[f] = [() => Array];
f().of(1);