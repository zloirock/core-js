import "core-js/modules/es.array.at";
// Inline function-type assertion supplies the `string[]` return type for an opaque callee.
declare const getItems: unknown;
(getItems as () => string[])().at(-1);