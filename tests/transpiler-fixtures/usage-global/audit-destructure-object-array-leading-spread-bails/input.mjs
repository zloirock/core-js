// The leading spread makes the selected array slot uncertain, so the at call needs both array and string
// support.
// The separate number literal independently requires Number.prototype.toFixed.
declare const spread: number[];
const { a: [, b] } = { a: [...spread, 'x'] };
const c = 42;
// @ts-expect-error the member read is the probe, and the right answer is a type without it
b.at(-1);
c.toFixed(2);
