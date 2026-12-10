// Negative: a TS cast around the string literal `'Symbol.iterator'` stays a plain property read
// and injects nothing.
const arr = [1, 2];
export const stringKey = arr[('Symbol.iterator') as string];
