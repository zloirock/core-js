// Tagged template against a generic static method `make<T>(...): T`: explicit `<string>`
// resolves `r` to `string` (`_atMaybeString`), proving the type argument survived TTE handling.
declare class Box {
  static make<T>(strs: TemplateStringsArray): T;
}
const r = Box.make<string>`hello`;
r.at(0);
