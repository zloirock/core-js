// Combined optional chain `arr.flat?.()?.map(x => x)` lowers to a conditional guard,
// and parenthesized trailing accesses (both optional `?.length` and eager `.length`)
// stay wrapped around that conditional so precedence is preserved.
const arr = [1, 2];
export const direct = arr.flat?.()?.map(x => x);
export const trailingOptional = (arr.flat?.()?.map(x => x))?.length;
export const trailingEager = (arr.flat?.()?.map(x => x)).length;
