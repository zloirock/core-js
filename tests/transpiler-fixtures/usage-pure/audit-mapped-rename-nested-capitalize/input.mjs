// `evalRenameTemplate` nested intrinsics `Capitalize<Lowercase<K & string>>`: both inner
// `Lowercase` and outer `Capitalize` must run so `'ITEMS'` -> `'Items'` (`_atMaybeArray`) and
// `'NAME'` -> `'Name'` (`_includesMaybeString`); dropping outer `Capitalize` loses both narrows.
type Pretty<T> = { [K in keyof T as Capitalize<Lowercase<K & string>>]: T[K] };
declare const r: Pretty<{ ITEMS: number[]; NAME: string }>;
r.Items.at(0);
r.Name.includes('a');
