// The getter receives its own arguments object. The enclosing
// arrow has no arguments binding to move the read into.
export const read = () => {
  const { slot: { [Symbol.iterator]: it } } = { get slot() { return arguments; } };
  return it;
};
