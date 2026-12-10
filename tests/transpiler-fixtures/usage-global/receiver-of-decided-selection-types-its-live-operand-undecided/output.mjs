import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
// Control: an undecided ternary keeps both `'abc'` and `[1]` arms, so `.at(0)` injects
// both `es.array.at` and `es.string.at` without masking from decided sibling rows.
export function undecided() {
  return (globalThis.flag ? 'abc' : [1]).at(0);
}