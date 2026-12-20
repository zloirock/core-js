import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.string.at";
// `Symbol(x).description` resolves to `string | undefined`, so chaining `.at(0)` narrows strictly
// to `es.string.at` (without `es.array.at`).
Symbol(x).description.at(0);