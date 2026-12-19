// `Pick<Source, 'items' | 'tags'>`: both picked array members narrow via polymorphic methods
// (`v.items.at(0)` -> `_atMaybeArray`, `v.tags.includes('x')` -> `_includesMaybeArray`).
type Source = { items: number[]; tags: string[]; meta: { ok: boolean } };
type Picked = Pick<Source, 'items' | 'tags'>;
declare const v: Picked;
v.items.at(0);
v.tags.includes('x');
