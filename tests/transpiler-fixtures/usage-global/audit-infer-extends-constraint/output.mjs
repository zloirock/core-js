import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// TS 4.7+ `infer U extends C` falls back to constraint `C` when the candidate element is `unknown`:
// `s.at(0)` narrows strictly to `es.string.at` and `a.includes(1)` strictly to `es.array.includes`.
type StrInner<T> = T extends Array<infer U extends string> ? U : never;
type ArrInner<T> = T extends Array<infer U extends number[]> ? U : never;
declare const opaque: unknown[];
declare const s: StrInner<typeof opaque>;
declare const a: ArrInner<typeof opaque>;
// @ts-expect-error the resolver binds the constraint where tsc infers nothing, and the false branch is never
s.at(0);
// @ts-expect-error the resolver binds the constraint where tsc infers nothing, and the false branch is never
a.includes(1);