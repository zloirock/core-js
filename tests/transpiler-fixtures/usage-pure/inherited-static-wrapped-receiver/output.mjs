import _RangeError$isError from "@core-js/pure/actual/range-error/is-error";
// A type assertion on RangeError preserves both the inherited patch and the ponyfill for an unpatched base.
function read(install: boolean) {
  if (install) Error.isError = (value): value is Error => value instanceof RangeError;
  return (!("isError" in (RangeError as typeof Error)) ? {
    isError: _RangeError$isError
  } : RangeError as typeof Error).isError(new Error());
}
export const result = [read(false), read(true)];