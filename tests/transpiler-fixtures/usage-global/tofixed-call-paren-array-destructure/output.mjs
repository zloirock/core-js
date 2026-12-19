import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.number.to-fixed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Parenthesized numeric array literal destructuring narrows `a` to number, so `a.at(0)` injects no array/string polyfill.
const [a] = ([1, 2, 3]);
a.toFixed(2);
a.at(0);