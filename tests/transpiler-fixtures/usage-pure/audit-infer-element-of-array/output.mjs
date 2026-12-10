import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
// `type ElementOf<T> = T extends (infer U)[] ? U : never` extracts the element type.
// `declare const first: ElementOf<typeof items>` resolves solely through the annotation to
// `number`, so `first.toFixed(2)` picks `_toFixedMaybeNumber` and `first.at(0)` stays raw
// (an unresolved type would rewrite `first.at(0)` to generic `_at`).
type ElementOf<T> = T extends (infer U)[] ? U : never;
declare const items: number[];
declare const first: ElementOf<typeof items>;
const repr = _toFixedMaybeNumber(first).call(first, 2);
// @ts-expect-error probing that `number` suppresses generic `.at` polyfill
const probe = first.at(0);
export { repr, probe };