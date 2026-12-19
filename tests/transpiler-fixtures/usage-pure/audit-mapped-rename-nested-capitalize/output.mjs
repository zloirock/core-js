import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// `evalRenameTemplate` nested intrinsics `Capitalize<Lowercase<K & string>>`: both inner
// `Lowercase` and outer `Capitalize` must run so `'ITEMS'` -> `'Items'` (`_atMaybeArray`) and
// `'NAME'` -> `'Name'` (`_includesMaybeString`); dropping outer `Capitalize` loses both narrows.
type Pretty<T> = { [K in keyof T as Capitalize<Lowercase<K & string>>]: T[K] };
declare const r: Pretty<{
  ITEMS: number[];
  NAME: string;
}>;
_atMaybeArray(_ref = r.Items).call(_ref, 0);
_includesMaybeString(_ref2 = r.Name).call(_ref2, 'a');