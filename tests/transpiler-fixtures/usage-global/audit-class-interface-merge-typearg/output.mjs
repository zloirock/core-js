import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.string.includes";
// Merged class+interface propagates concrete `T` to methods and fields: `C<number[]>` narrows
// `.at` and `.find` to Array only, while `C<string>` narrows `.includes` to String only.
class C<T> {
  construct(): void {}
}
interface C<T> {
  extra(): T;
  box: T;
}
declare const x: C<number[]>;
declare const y: C<string>;
x.extra().at(0);
x.box.find(Boolean);
y.extra().includes('a');