// Tagged template against a generic class instance method `pull<U>(...): U`: explicit `<string>`
// resolves `r` to `string` (`_atMaybeString`), proving the type argument survived TTE handling.
declare class Box<T> {
  pull<U>(strs: TemplateStringsArray): U;
}
declare const b: Box<number>;
const r = b.pull<string>`hello`;
r.at(0);
