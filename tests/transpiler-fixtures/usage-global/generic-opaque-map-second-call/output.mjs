import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Generic type-parameter substitutions do not leak across calls: the first call passes an opaque
// value, and the second call passes a string so only `es.string.includes` is added for `.includes`.
type Opaque = {
  z: 1;
};
declare const opaque: Opaque;
function twice<T = string>(x: T | null): T {
  return x as any;
}
// @ts-expect-error the member read is the probe, and the right answer is a type without it
twice(opaque).at(0);
twice('abc').includes('b');