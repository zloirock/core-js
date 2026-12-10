// A callable slot that is observably reassigned loses its declared call-return narrowing
// (degrading to generic `_at`), while an untouched slot keeps `_atMaybeArray`. Reading the slot
// itself still yields a `Function` (suppressing generic `_at` on `reassignedMethod.pick.at(0)`).
const reassignedMethod = { pick(): string[] { return ['a']; } };
(reassignedMethod as any).pick = () => 'zz';
export const methodDegraded = reassignedMethod.pick().at(0);
const keptMethod = { pick(): string[] { return ['a']; } };
export const methodNarrowed = keptMethod.pick().at(0);
// The same rule on a class field holding a function
class Swapped {
  pick: () => string[] = () => ['a'];
  swap() { this.pick = (() => 'zz') as any; }
}
declare const swapped: Swapped;
export const fieldDegraded = swapped.pick().at(0);
class Stable {
  pick: () => string[] = () => ['a'];
}
declare const stable: Stable;
export const fieldNarrowed = stable.pick().at(0);
// @ts-expect-error probing that Function suppresses generic .at polyfill
export const slotValue = reassignedMethod.pick.at(0);
