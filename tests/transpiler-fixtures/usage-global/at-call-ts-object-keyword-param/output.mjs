import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// TypeScript `object` keyword parameter stays unnarrowed for `.at(-1)` (emits both `es.array.at` and `es.string.at`).
function f(x: object) {
  // @ts-expect-error `object` has no `.at`; verifies `object` annotation does not narrow to a single built-in
  x.at(-1);
}