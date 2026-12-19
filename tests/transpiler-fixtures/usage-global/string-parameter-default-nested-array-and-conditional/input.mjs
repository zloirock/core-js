// Nested array and conditional string parameter defaults widen on open callers in global mode.
// Pure rewrites the array element generically and leaves the conditional default native.
export function fromArray([{ at }] = ['abc']) { return at; }
export function fromCond({ includes } = cond ? 'a' : 'b') { return includes; }
