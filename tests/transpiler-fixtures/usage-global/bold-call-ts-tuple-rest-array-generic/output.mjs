import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Generic tuple rest `...Array<string>` keeps homogeneous `string` inner on `.at()`:
// `tuple.at(0).slice(0)` suppresses `es.array.slice` and `tuple.at(1).includes('a')` narrows to String.
declare const tuple: [string, ...Array<string>];
tuple.at(0).slice(0);
tuple.at(1).includes('a');