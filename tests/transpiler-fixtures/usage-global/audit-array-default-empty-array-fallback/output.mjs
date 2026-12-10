import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Array destructuring of an empty literal always takes the string default `'fallback'`,
// so `a.at(0)` narrows to `es.string.at` without loading `es.array.at`.
const [a = 'fallback'] = [];
a.at(0);