import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// Two-parameter merged class+interface propagates both `T` (`string`) and `U` (`number[]`)
// through `tup()`, narrowing slot 0 to `es.string.at` and slot 1 to `es.array.includes`.
class C<T, U> {
  construct(): void {}
}
interface C<T, U> {
  tup(): [T, U];
}
declare const x: C<string, number[]>;
x.tup()[0].at(0);
x.tup()[1].includes(0);