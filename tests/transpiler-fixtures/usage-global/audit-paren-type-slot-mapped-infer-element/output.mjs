import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
// Parenthesized `(infer U)` inside `Array<(infer U)>` preserves `number[]` elements,
// narrowing `inferred.at(0)` to `es.array.at` and `.includes(1)` strictly to `es.array.includes`.
type Elem<T> = T extends Array<infer U> ? U[] : never;
declare const inferred: Elem<number[][]>;
inferred.at(0).includes(1);