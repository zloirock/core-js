import "core-js/modules/es.object.entries";
import "core-js/modules/es.global-this";
// Control: a dominating unconditional `var G = globalThis` assignment resolves the nested
// `Object.entries` destructuring directly.
export function unconditionalNested() {
  var G = globalThis;
  const {
    Object: {
      entries
    }
  } = G;
  return entries({
    a: 1
  });
}