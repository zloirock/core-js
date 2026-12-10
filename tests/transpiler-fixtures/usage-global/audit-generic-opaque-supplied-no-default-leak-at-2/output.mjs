import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Explicit unresolvable type argument `<Opaque>` must not leak the `= number[]` default;
// `.at(0)` degrades to generic (`es.array.at` + `es.string.at`).
type Opaque = {
  z: 1;
};
function makeExplicit<T = number[]>(): T {
  return [] as any;
}
// @ts-expect-error the member read is the probe, and the right answer is a type without it
makeExplicit<Opaque>().at(0);