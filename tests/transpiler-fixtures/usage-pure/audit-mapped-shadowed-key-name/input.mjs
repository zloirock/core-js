// Outer alias type-param `K` is shadowed by the mapped type's inner `K` binding. Distinct field
// types (`items: number[]`, `label: string`) prove per-key lookup maps each field to its own type.
type Wrap<K> = { [K in keyof { items: number[]; label: string }]: { items: number[]; label: string }[K] };
declare const r: Wrap<symbol>;
r.items.at(0);
r.label.includes('foo');
