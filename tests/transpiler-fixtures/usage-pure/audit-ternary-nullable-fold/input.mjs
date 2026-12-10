// Nullable ternary branches (`c ? arr : null`) fold away for an unknown runtime `flag`,
// narrowing `exprBody(flag)` / `blockBody(flag)` to Array, while a non-nullish conflict
// (`c ? arr : 's'`) degrades to generic `_includes`.
declare const flag: boolean;
const arr: number[] = [1];
const exprBody = (c: boolean) => c ? arr : null;
exprBody(flag).at(0);
const blockBody = (c: boolean) => { return c ? arr : null; };
blockBody(flag).includes(1);
const conflict = (c: boolean) => c ? arr : 's';
// @ts-expect-error a call on a union receiver tsc cannot type is the shape under test
conflict(flag).includes(1);
