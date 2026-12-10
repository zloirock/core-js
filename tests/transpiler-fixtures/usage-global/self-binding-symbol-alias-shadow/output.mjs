import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Usage-global termination parity for self-referential `Symbol.iterator` shadows: walks stop at each
// self-binding (`iterator`, `iterator()`, `iterator?.x`, `{ [Symbol.iterator]: method } = method`)
// without infinite recursion while preserving the outer alias's `Symbol.iterator` modules.
// Because `const { iterator } = Symbol` already loads that bundle, the pure twin locks native non-rewriting.
const {
  iterator
} = Symbol;
{
  const {
    iterator
  } = iterator;
  first[iterator];
}
{
  const {
    iterator
  } = iterator();
  second[iterator];
}
{
  const iterator = iterator?.x;
  third[iterator];
}
const {
  [Symbol.iterator]: method
} = method;
fourth[method];
last[iterator];