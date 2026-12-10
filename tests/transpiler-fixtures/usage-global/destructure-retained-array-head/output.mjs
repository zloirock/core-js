import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// An empty argument element selects the nested `= Array` default and injects `es.array.of`
// independently of array-pattern's `es.array.from`.
function f([{
  of,
  [(effect(), 'unknown')]: x
} = Array]) {
  return [of, x];
}
f([void 0]);