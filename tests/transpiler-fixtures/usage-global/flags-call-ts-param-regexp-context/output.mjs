import "core-js/modules/es.regexp.constructor";
import "core-js/modules/es.regexp.dot-all";
import "core-js/modules/es.regexp.exec";
import "core-js/modules/es.regexp.flags";
import "core-js/modules/es.regexp.sticky";
// `x: RegExp` narrows `x` to RegExp so `.flags` emits `es.regexp.flags` while `.at(0)` stays unpolyfilled.
function foo(x: RegExp) {
  x.flags;
  // @ts-expect-error RegExp has no .at; losing narrowing would emit array/string .at
  x.at(0);
}