import _globalThis from "@core-js/pure/actual/global-this";
import _Object$entries from "@core-js/pure/actual/object/entries";
// Control: a dominating unconditional `var G = globalThis` assignment resolves the nested
// `Object.entries` destructuring directly.
export function unconditionalNested() {
  var G = _globalThis;
  const {
    Object: {
      entries
    }
  } = {
    Object: {
      entries: _Object$entries
    }
  };
  return entries({
    a: 1
  });
}