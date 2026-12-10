import _Map from "@core-js/pure/actual/map/constructor";
// Global calls wrapped in TS `as` (`((globalThis as any).Map)()` and `(Map as any)()`) peel the
// cast and recognize the global constructor call.
_Map();
_Map();