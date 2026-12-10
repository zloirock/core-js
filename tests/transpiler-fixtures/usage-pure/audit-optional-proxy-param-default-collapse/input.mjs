// Exported rest-bearing parameter defaults stay in the parameter list while collapsing their
// optional `.self` proxy hops to `_self.Array`, `_self.Object`, `_self['Object']`, and `_Map`.
export function f({ from, ...rest } = globalThis?.self?.Array) { return [from, rest]; }
export function g({ of: o, ...r2 } = globalThis.self?.Array) { return [o, r2]; }
export function h({ keys, ...r3 } = (globalThis)?.self.Object) { return [keys, r3]; }
export function k({ entries, ...r4 } = globalThis.self['Object']) { return [entries, r4]; }
export function n({ groupBy: g2, ...r5 } = globalThis?.self?.['Map']) { return [g2, r5]; }
