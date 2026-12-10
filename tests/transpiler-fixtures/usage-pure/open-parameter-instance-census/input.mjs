// An exported function, an escaped function and a callback have unknown callers.
// Pure dispatches generically on each incoming receiver (`at`, `includes`, `entries`).
export function exposed({ at }) { return at; }
function escaping({ includes }) { return includes; }
hand(escaping);
subscribe(({ entries }) => entries);
