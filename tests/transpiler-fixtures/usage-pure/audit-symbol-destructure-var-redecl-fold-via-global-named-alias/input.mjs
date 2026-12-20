// A function-local alias named `Symbol` must not shadow the real global outside its scope:
// the outer well-known-symbol read still folds.
function globalNamedAlias() {
  const { iterator: Symbol } = globalThis.Symbol;
  return [][Symbol];
}
export const viaGlobalNamedAlias = globalNamedAlias();
export const viaRealGlobal = [1, 2][Symbol.iterator];
