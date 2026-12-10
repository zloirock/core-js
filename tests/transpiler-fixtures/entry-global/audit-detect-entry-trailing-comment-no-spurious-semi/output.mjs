import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// Removed entry import after `var x = 1; // trailing` and before `(fn)()`: both emitters
// keep the two statements separate without merging `1` into a call on `(fn)()`.
var x = 1; // trailing

fn();