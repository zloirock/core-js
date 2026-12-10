import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Named tuple rest `...rest: string[]` keeps homogeneous `string` inner on `.at()`:
// `tuple.at(0).slice(0)` suppresses `es.array.slice` and `tuple.at(1).includes('a')` narrows to String.
declare const tuple: [first: string, ...rest: string[]];
tuple.at(0).slice(0);
tuple.at(1).includes('a');