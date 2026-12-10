import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// `new Array<string>(3).at(0)` narrows the element type to `string`, so `.includes` emits only `es.string.includes`.
new Array<string>(3).at(0).includes('a');