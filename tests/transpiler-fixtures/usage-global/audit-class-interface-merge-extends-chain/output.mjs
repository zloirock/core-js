import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Merged generic class+interface extending `Base<T>` threads `string` through `Base<U>`,
// so `x.extra().at(0).includes('a')` narrows strictly to `es.array.at` and `es.string.includes`.
interface Base<U> {
  extra(): U[];
}
class C<T> {
  construct(): void {}
}
interface C<T> extends Base<T> {}
declare const x: C<string>;
x.extra().at(0).includes('a');