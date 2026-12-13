import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Annotated empty array `string[]` narrows `.at(0)` to string so `.includes` injects only `es.string.includes`.
const arr: string[] = [];
arr.at(0)?.includes('0');