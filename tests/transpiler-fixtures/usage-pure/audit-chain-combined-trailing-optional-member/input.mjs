// Trailing optional member call `arr.flat?.()?.map(x => x)` chains two Array helpers inside
// a single nullish-guarded conditional expression.
const arr = [1, 2];
arr.flat?.()?.map(x => x);
