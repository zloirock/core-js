import "core-js/modules/es.array.at";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.array.to-sorted";
import "core-js/modules/es.string.includes";
// `toSorted()` preserves element type `string` so `.at(0).includes` injects only `es.string.includes`.
const arr: string[] = ['a', 'b', 'c'];
arr.toSorted().at(0)?.includes('a');