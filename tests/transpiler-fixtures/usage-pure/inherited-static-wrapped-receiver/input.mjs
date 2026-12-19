// A type assertion on RangeError preserves both the inherited patch and the ponyfill for an unpatched base.
function read(install: boolean) {
  if (install) Error.isError = (value): value is Error => value instanceof RangeError;
  return (RangeError as typeof Error).isError(new Error());
}
export const result = [read(false), read(true)];
