import _RangeError$isError from "@core-js/pure/actual/range-error/is-error";
// RangeError.isError needs its ponyfill before the base write and sees the inherited patch afterward.
const first = _RangeError$isError(0);
Error.isError = () => 23;
export const result = [first, RangeError.isError(0)];