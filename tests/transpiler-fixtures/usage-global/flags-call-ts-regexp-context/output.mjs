import "core-js/modules/es.regexp.constructor";
import "core-js/modules/es.regexp.dot-all";
import "core-js/modules/es.regexp.exec";
import "core-js/modules/es.regexp.flags";
import "core-js/modules/es.regexp.sticky";
// `(x as RegExp)` narrows the receiver to RegExp so `.at(0)` does not emit array/string `.at`.
declare const x: unknown;
(x as RegExp).flags;
// @ts-expect-error RegExp has no .at; losing narrowing would emit array/string .at
(x as RegExp).at(0);