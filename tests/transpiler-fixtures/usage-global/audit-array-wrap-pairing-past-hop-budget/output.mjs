import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// An array-wrapped parameter pairing positionally past 32 nesting levels still resolves `Array.of`
// without being masked by the array-pattern protocol's `es.array.from`.
export function paired([[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[{
  of
}]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]] = [[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[Array]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]) {
  return of(1);
}