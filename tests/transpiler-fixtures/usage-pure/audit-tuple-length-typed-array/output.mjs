import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// `Pair['length']` on a 2-tuple resolves to numeric literal `2`, so the conditional type selects
// `string` (`_atMaybeString`) rather than `number[]` (`_atMaybeArray`) or generic `_at`.
type Pair = [string, string];
type Check = Pair['length'] extends 2 ? string : number[];
declare const r: Check;
export const repr = _atMaybeString(r).call(r, 0);