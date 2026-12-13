import _Array$of from "@core-js/pure/actual/array/of";
import _Map from "@core-js/pure/actual/map";
// Writing another key does not suppress a static polyfill.
for (const c of [Array, _Map]) c.extra = 1;
export const result = _Array$of(1);