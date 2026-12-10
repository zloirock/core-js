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
m.items.at(0);
m.label.includes('a');
