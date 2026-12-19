// Three optional static-call shapes with trailing instance calls:
// - `bareCtorStatic` and `seqStaticCall` keep the `null == ... ? void 0 : ...` guard on `window`;
// - `aliasStaticCall` erases the guard for defined `g = globalThis` and folds `(w = g, _Array$from)`.
let w;
let v;
let c = 0;
const g = globalThis;
export const bareCtorStatic = globalThis.window?.Number.MAX_SAFE_INTEGER.toFixed(1);
export const aliasStaticCall = (w = g)?.Array.from([1]).includes(1);
export const seqStaticCall = ((c++, v = globalThis.window))?.Array.of(5).at(0);
