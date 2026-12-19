import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _values from "@core-js/pure/actual/instance/values";
// Keep at on the array branch. On IE 11 the global branch currently
// throws while extracting at because it misses the Object.values polyfill.
export function read(flag) {
  let g = {
    Object: {
      values: [10, 20]
    }
  };
  try {
    if (flag) g = _globalThis;
  } catch {}
  const at = _at(_values(g.Object));
  return flag ? typeof at : at.call([10, 20], -1);
}