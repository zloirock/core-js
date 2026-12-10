// `Awaited<[...Promise<number[]>[]]>` leaves tuple rest elements as `Promise<number[]>`, so
// `t[0].at(0)` stays unpolyfilled (neither `_atMaybeArray` nor generic `_at`).
type T = Awaited<[...Promise<number[]>[]]>;
declare const t: T;
// @ts-expect-error the member read is the probe, and the right answer is a type without it
function go() {
  t[0].at(0);
}