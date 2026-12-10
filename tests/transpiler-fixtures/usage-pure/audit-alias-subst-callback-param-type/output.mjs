import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// receiver's type alias substitution (`T = string`) reaches the callback parameter's annotation.
// reading `items[0].at(0)` directly observes `string` (`_atMaybeString`) rather than raw `T`.
type Holder<T> = {
  use(callback: (item: T[]) => void): void;
};
declare const h: Holder<string>;
h.use(items => {
  var _ref;
  _atMaybeString(_ref = items[0]).call(_ref, 0);
});