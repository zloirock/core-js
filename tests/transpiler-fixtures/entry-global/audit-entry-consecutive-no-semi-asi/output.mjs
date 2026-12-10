import "core-js/modules/es.array.at";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat";
// Two consecutive unterminated entry imports before a bracket-leading statement: removing
// both keeps the following array expression statement intact with no malformed boundary.

[1, 2].forEach(x => x);