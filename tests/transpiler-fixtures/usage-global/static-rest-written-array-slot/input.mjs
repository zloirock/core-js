// A write to the slot invalidates its original constructor (`of` avoids ArrayPattern's `from` mask, so `es.array.of` stays absent).
const source = [Array];
const custom = () => 9;
source[0] = { of: custom, extra: 7 };
const [{ of, ...rest }] = source;
export const result = [of(), rest];
