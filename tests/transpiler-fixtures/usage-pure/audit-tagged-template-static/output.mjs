import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Tagged template against a generic static method `make<T>(...): T`: explicit `<string>`
// resolves `r` to `string` (`_atMaybeString`), proving the type argument survived TTE handling.
declare class Box {
  static make<T>(strs: TemplateStringsArray): T;
}
const r = Box.make<string>`hello`;
_atMaybeString(r).call(r, 0);