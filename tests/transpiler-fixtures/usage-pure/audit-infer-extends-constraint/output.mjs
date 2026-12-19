import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// `infer U extends Constraint` (TS 4.7+) attaches a constraint to the inferred placeholder.
// Both `FirstNumber` (`f: number` -> `_toFixedMaybeNumber`, suppressing generic `.at`) and
// `FirstText` (`word: string` -> `_atMaybeString`) act directly as receivers.
type FirstNumber<T> = T extends [infer U extends number, ...any[]] ? U : never;
declare const f: FirstNumber<[number, string]>;
_toFixedMaybeNumber(f).call(f, 2);
// @ts-expect-error probing that `number` suppresses generic `.at` polyfill
f.at(0);
type FirstText<T> = T extends [infer U extends string, ...unknown[]] ? U : never;
declare const word: FirstText<['word', number]>;
_atMaybeString(word).call(word, 0);