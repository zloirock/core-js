// Two consecutive unterminated entry imports before a bracket-leading statement: removing
// both keeps the following array expression statement intact with no malformed boundary.
import "core-js/actual/array/flat"
import "core-js/actual/array/at"
[1, 2].forEach(x => x);
