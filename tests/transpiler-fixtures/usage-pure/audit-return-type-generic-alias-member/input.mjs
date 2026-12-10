// `ReturnType<Fn<string>>` where `Fn<T> = () => T[]`: resolves both the outer array (`xs.at(0)`
// -> `_atMaybeArray`) and the substituted element type (`xs[0].includes('a')` -> `_includesMaybeString`).
type Fn<T> = () => T[];
declare const xs: ReturnType<Fn<string>>;
xs.at(0);
xs[0].includes('a');
