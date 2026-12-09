// When a file reads and mutates a built-in prototype method and also imports its exact pure entry
// directly, the plugin reuses that existing binding instead of emitting a duplicate import.
import _at from "@core-js/pure/actual/array/instance/at";

const preAt = [1].at(0);
Array.prototype.at = () => {};

export { _at, preAt };
