// Nested mirror in a runtime ternary (`const cond1 = globalThis.flag`): both branches are live,
// so the global branch synthesizes `{ Array: { of: _Array$of } }` while the fallback stays intact.
const cond1 = globalThis.flag;
export function viaMirrorTernary({ Array: { of } } = cond1 ? globalThis.window?.self : { Array: { of: () => 1 } }) { return of; }
