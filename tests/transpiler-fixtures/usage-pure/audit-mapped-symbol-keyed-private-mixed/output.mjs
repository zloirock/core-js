import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Keyof-source mapped enumeration (`as K`, bypassing passthrough) over a class with a private
// field `#priv`: private fields are skipped while public string-keyed properties keep their
// narrow types (`items` -> `_atMaybeArray`, `label` -> `_includesMaybeString`).
class Mixed {
  #priv = 1;
  declare items: number[];
  declare label: string;
}
type Mapped = { [K in keyof Mixed as K]: Mixed[K] };
declare const m: Mapped;
_atMaybeArray(_ref = m.items).call(_ref, 0);
_includesMaybeString(_ref2 = m.label).call(_ref2, 'a');