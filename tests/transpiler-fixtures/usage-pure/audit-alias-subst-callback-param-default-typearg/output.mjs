import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// receiver alias instantiated without explicit type-arg falls back to the declared default (`T = string`).
// reading `items[0].at(0)` observes the substituted default element type (`_atMaybeString`).
type Holder<T = string> = {
  use(cb: (items: T[]) => void): void;
};
declare const h: Holder;
h.use(items => {
  var _ref;
  _atMaybeString(_ref = items[0]).call(_ref, 0);
});