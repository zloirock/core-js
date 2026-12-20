// `substTypeRefAsType` joins qualified segments on `NS.Foo<T>` during type-param substitution:
// `Wrap<string>` resolves to `string[]` (`_atMaybeArray`) and element `r[0]` resolves to
// `string` (`_includesMaybeString`).
declare namespace NS {
  type Foo<T> = T[];
}
type Wrap<T> = NS.Foo<T>;
declare const r: Wrap<string>;
r.at(0);
r[0].includes('a');
