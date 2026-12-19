import _globalThis from "@core-js/pure/actual/global-this";
// An unresolvable computed key `[getKey()]` inside a mixed pattern default declines the mirror
// and leaves the pattern native (importing only `_globalThis`), even in a statement-body arrow.
export const statementBodyBail = (([{
  Set: S7,
  [getKey()]: y7,
  Array: {
    of: of7
  }
} = _globalThis]) => {
  return [S7, of7, y7];
})([]);