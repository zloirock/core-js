// RangeError.isError needs its ponyfill before the base write and sees the inherited patch afterward.
const first = RangeError.isError(0);
Error.isError = () => 23;
export const result = [first, RangeError.isError(0)];
