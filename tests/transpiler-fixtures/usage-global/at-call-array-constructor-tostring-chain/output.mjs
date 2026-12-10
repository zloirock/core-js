import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.regexp.to-string";
import "core-js/modules/es.string.at";
// Chaining `.constructor.toString().at(0)` narrows `.at` to `es.string.at` alongside `to-string`.
[1, 2].constructor.toString().at(0);