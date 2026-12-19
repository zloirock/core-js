// An effectful iterator key over an array literal runs the key effect ahead of
// `_getIteratorMethod([1, 2])` directly without allocating a temporary ref.
const { [(se(), Symbol.iterator)]: { name } } = [1, 2];
export { name };
