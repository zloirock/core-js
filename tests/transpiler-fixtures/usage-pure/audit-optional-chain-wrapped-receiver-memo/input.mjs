// A parenthesized optional-chain member receiver `(arr?.b).includes(1)` is memoized
// into `_ref` so `b` is read once for both helper lookup and `.call`.
const arr: any[] = [1, 2];
// @ts-expect-error the member read is the probe, and the right answer is a type without it
(arr?.b).includes(1);
