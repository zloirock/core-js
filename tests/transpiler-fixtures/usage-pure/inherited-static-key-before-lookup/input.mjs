// The key runs before the argument. A patch receives RangeError as this; the standard brand check ignores it.
const events = [];
function read(install) {
  if (install) Error.isError = function () { return this === RangeError && 23; };
  return globalThis.RangeError[(events.push('key'), 'isError')]((events.push('arg'), 0));
}
export const result = [read(false), read(true), events];
