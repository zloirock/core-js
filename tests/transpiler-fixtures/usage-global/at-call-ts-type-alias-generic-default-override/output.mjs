import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Explicit `<string>` overrides default `<T = number>` on `Items`, so `x.at(0).includes('a')`
// narrows strictly to `es.array.at` and `es.string.includes`.
type Items<T = number> = T[];
declare const x: Items<string>;
x.at(0).includes('a');