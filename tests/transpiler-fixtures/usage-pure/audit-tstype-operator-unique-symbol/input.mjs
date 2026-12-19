// TSTypeOperator with `unique` wrapping `symbol` unwraps to the `symbol` primitive, so reading
// `.at(0)` off a `unique symbol` or `.includes('a')` off a `(unique symbol)[]` element stays raw
// (0 imports) instead of falling back to generic `_at` / `_includes`.
declare const sym: unique symbol;
// @ts-expect-error probing that unique symbol unwraps to symbol and suppresses generic .at
sym.at(0);
// @ts-expect-error a unique symbol where tsc refuses one is the shape under test
declare const ks: (unique symbol)[];
// @ts-expect-error probing that unique symbol element suppresses generic .includes
ks[0].includes('a');
