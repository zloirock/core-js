// The function type's inner T shadows the supplied array type, leaving r.x.at generic. The unshadowed alias
// supplies an array for includes.

type Shadowed<T> = <T>() => { x: T };
declare const r: ReturnType<Shadowed<string[]>>;

// signature-local <T> shadowed -> r.x is unknown -> no wrong array-Maybe helper injected
// @ts-expect-error the member read is the probe, and the right answer is a type without it
r.x.at(0);

type AliasT<T> = () => { x: T };
declare const r2: ReturnType<AliasT<string[]>>;

// alias-level T (no inner <T>) IS the structural return type -> real array narrow
r2.x.includes("a");
