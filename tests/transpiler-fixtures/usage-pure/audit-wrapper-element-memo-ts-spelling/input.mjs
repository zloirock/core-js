// A wrapper element memo and direct wrapper dispatch both keep their TS cast,
// non-null, or satisfies wrapper as written.
declare const fallback: any;
const arr = [3, [1, 2]] as number[];
const [{ at: viaDirectCast }] = [(arr.flat() as any)];
const [{ at: viaDirectNonNull }] = [arr.flat()!];
const [{ at: viaDirectSatisfies }] = [(arr.flat() satisfies unknown)];
const [{ at: viaCast = fallback }] = [(arr.flat() as any)];
const [{ at: viaNonNull = fallback }] = [arr.flat()!];
const [{ at: viaSatisfies = fallback }] = [(arr.flat() satisfies unknown)];
const { at: viaFlatCast } = (arr.flat() as any);
export { viaDirectCast, viaDirectNonNull, viaDirectSatisfies, viaCast, viaNonNull, viaSatisfies, viaFlatCast };
