import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// receiver alias has two type-args; each callback parameter slot narrows independently through
// the deep subst (`T = number[]` -> `_atMaybeArray`, `U = string` -> `_includesMaybeString`).
type Holder<T, U> = {
  use(cb: (a: T, b: U) => void): void;
};
declare const h: Holder<number[], string>;
h.use((a, b) => {
  _atMaybeArray(a).call(a, 0);
  _includesMaybeString(b).call(b, 'x');
});