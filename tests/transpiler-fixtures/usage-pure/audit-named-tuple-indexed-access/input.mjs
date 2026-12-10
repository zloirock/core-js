// Named tuple indexed access `[items: number[], label: string][0 | 1]` peels TSNamedTupleMember
// and selects the requested position: index `0` -> `_includesMaybeArray`, index `1` ->
// `_atMaybeString` / `_includesMaybeString`.
type Pair = [items: number[], label: string];
declare const t: Pair;
t[0].includes(1);
t[1].at(0);
declare const second: Pair[1];
second.includes('x');
