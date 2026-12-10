import "core-js/modules/es.array.includes";
// A `declare class` instance method (`TSDeclareMethod` / `MethodDefinition` shape) exposes its
// return type to `ReturnType<typeof x.method>`, narrowing `r.includes(0)` strictly to `es.array.includes`.
declare class X {
  method(): number[];
}
declare const x: X;
type R = ReturnType<typeof x.method>;
declare const r: R;
r.includes(0);