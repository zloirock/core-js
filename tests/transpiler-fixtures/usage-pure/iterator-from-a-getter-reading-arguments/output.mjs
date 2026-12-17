import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
// The getter receives its own arguments object. The enclosing
// arrow has no arguments binding to move the read into.
export const read = () => {
  const it = _getIteratorMethod({
    get slot() {
      return arguments;
    }
  }.slot);
  return it;
};