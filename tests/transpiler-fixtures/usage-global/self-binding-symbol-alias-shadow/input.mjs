// Usage-global termination parity for self-referential `Symbol.iterator` shadows: walks stop at each
// self-binding (`iterator`, `iterator()`, `iterator?.x`, `{ [Symbol.iterator]: method } = method`)
// without infinite recursion while preserving the outer alias's `Symbol.iterator` modules.
// Because `const { iterator } = Symbol` already loads that bundle, the pure twin locks native non-rewriting.
const { iterator } = Symbol;
{
  const { iterator } = iterator;
  first[iterator];
}
{
  const { iterator } = iterator();
  second[iterator];
}
{
  const iterator = iterator?.x;
  third[iterator];
}
const { [Symbol.iterator]: method } = method;
fourth[method];
last[iterator];
