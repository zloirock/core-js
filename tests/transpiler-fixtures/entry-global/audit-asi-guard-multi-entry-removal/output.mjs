import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// Two consecutive entry imports between an unterminated `var x = 1` and a bracket-leading
// statement: the first import ends with `;`, so the second removal's backward ASI scan must
// skip past the prior removed range and still guard `var x = 1` with `;`.
var x = 1;
[1, 2, 3].forEach(n => x = n);