import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Discriminated union narrow on generic alias `Foo<string>`: `if (x.kind === 'a')` narrows to
// `{ kind: 'a'; val: T[] }` and carries `T = string` so `x.val` emits `_includesMaybeArray` and
// `x.val[0]` emits `_atMaybeString`.
type Foo<T> = {
  kind: 'a';
  val: T[];
} | {
  kind: 'b';
  val: T;
};
declare const x: Foo<string>;
if (x.kind === 'a') {
  var _ref, _ref2;
  _includesMaybeArray(_ref = x.val).call(_ref, 'a');
  _atMaybeString(_ref2 = x.val[0]).call(_ref2, 0);
}