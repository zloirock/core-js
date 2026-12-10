// Two consecutive entry imports between an unterminated `var x = 1` and a bracket-leading
// statement: the first import ends with `;`, so the second removal's backward ASI scan must
// skip past the prior removed range and still guard `var x = 1` with `;`.
var x = 1
import 'core-js/actual/array/from';
import 'core-js/actual/array/at'
[1, 2, 3].forEach(n => x = n)
