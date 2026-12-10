import "core-js/modules/es.array.at";
// Variable holding a function-type assertion supplies the `string[]` return type for an opaque callee.
declare const getItems: unknown;
const fn = getItems as () => string[];
fn().at(-1);