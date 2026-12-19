import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
// Nested mirror in a runtime ternary (`const cond1 = globalThis.flag`): both branches are live,
// so the global branch synthesizes `{ Array: { of: _Array$of } }` while the fallback stays intact.
const cond1 = _globalThis.flag;
export function viaMirrorTernary({
  Array: {
    of
  }
} = cond1 ? {
  Array: {
    of: _Array$of
  }
} : {
  Array: {
    of: () => 1
  }
}) {
  return of;
}