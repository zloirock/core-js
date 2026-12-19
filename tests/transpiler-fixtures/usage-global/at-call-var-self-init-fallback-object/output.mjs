import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Self-referencing `var n = n ? n : {}` emits generic `at` modules (`es.array.at` + `es.string.at`).
var n = n ? n : {};
n.at(0);