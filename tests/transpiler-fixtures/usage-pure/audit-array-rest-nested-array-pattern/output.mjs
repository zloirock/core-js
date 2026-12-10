import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// `const [, ...[head]] = arr` over `[number[], string]`: the leading hole offsets the nested
// rest ArrayPattern by 1, so `head` resolves to `string` (`_atMaybeString`), not index 0 (`number[]`).
declare const arr: [number[], string];
const [, ...[head]] = arr;
_atMaybeString(head).call(head, 0);