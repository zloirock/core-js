// Forwarded tuple spread preserves element order: index 0 is `number` and index 1 is `string`,
// so `second(...xs, [7])` resolves `U` to `string` (`_atMaybeString`).
function second<T, U>(a: T, b: U, ...rest: unknown[]): U { return b; }
const xs = [17, "def"] as const;
export const result = second(...xs, [7]).at(0);
