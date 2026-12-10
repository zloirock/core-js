// Global calls wrapped in TS `as` (`((globalThis as any).Map)()` and `(Map as any)()`) peel the
// cast and recognize the global constructor call.
((globalThis as any).Map)();
(Map as any)();
