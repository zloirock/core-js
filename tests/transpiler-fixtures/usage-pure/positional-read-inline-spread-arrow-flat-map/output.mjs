import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
// Nested positional destructure through an inline spread keeps Array type for `.flatMap` and `.at`.
const [[viaNestedRead]] = [...[[[1]]]];
_flatMapMaybeArray(viaNestedRead).call(viaNestedRead, x => x);
_atMaybeArray(viaNestedRead).call(viaNestedRead, 0);
export { viaNestedRead };