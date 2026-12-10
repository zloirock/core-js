import _at from "@core-js/pure/actual/instance/at";
// Numeric-index access on a tuple with a leading spread `[...a, 'tail']`: element 1 depends on
// runtime length, so narrowing bails and `result.at(0)` degrades to generic `_at`.
function pickFirst<T extends [unknown, unknown]>(t: T): T[1] {
  return t[1] as T[1];
}
const a: number[] = [10, 20];
// @ts-expect-error a spread argument tsc cannot place is the shape under test
const result = pickFirst([...a, 'tail'] as const);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_at(result).call(result, 0);