// `include: ['es.array.find|es.string.repeat']` on Chrome 130 (where all three methods are
// native): pattern compilation wraps the alternation in `(?:...)` so anchors apply to the whole
// alternation. `Array#find` and `String#repeat` are forced, while `Array#findIndex` stays native
// (unwrapped anchors would let `^es.array.find` match `es.array.find-index`).
export const a = [1, 2, 3].find(Boolean);
export const i = [1, 2, 3].findIndex(Boolean);
export const s = 'hi'.repeat(3);
