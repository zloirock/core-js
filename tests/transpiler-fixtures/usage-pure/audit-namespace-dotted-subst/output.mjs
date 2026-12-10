import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref;
// `substTypeRefAsType` joins qualified segments on `NS.Foo<T>` during type-param substitution:
// `Wrap<string>` resolves to `string[]` (`_atMaybeArray`) and element `r[0]` resolves to
// `string` (`_includesMaybeString`).
declare namespace NS {
  type Foo<T> = T[];
}
type Wrap<T> = NS.Foo<T>;
declare const r: Wrap<string>;
_atMaybeArray(r).call(r, 0);
_includesMaybeString(_ref = r[0]).call(_ref, 'a');