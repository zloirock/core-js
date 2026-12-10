// `const [, ...[head]] = arr` over `[number[], string]`: the leading hole offsets the nested
// rest ArrayPattern by 1, so `head` resolves to `string` (`_atMaybeString`), not index 0 (`number[]`).
declare const arr: [number[], string];
const [, ...[head]] = arr;
head.at(0);
