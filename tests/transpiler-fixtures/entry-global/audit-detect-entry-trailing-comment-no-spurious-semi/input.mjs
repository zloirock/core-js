// Removed entry import after `var x = 1; // trailing` and before `(fn)()`: both emitters
// keep the two statements separate without merging `1` into a call on `(fn)()`.
var x = 1; // trailing
import 'core-js/actual/array/from';
(fn)()
