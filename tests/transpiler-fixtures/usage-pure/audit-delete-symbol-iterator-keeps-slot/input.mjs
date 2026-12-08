// `delete` requires a member slot: `[Symbol.iterator]` swaps only its key instead of folding into
// a helper call, while reading the same property outside `delete` still folds.
const arr = [3, [1, 2]];
export const c1 = (() => { delete globalThis[Symbol.iterator]; return 1; })();
export const c2 = (() => { delete (arr[Symbol.iterator]); return 1; })();
// Negative: the same read outside `delete` folds to `get-iterator-method`.
export const c3 = globalThis[Symbol.iterator];
export const r = [c1, c2, typeof c3];
