// A trailing spread (`{ kind: 'a', data: 'hi', ...fragment }`) can overwrite earlier literal keys,
// so narrowing bails to generic `_at`; a leading spread followed by literal keys (`{ ...fragment, kind: 'a', data: 'hi' }`)
// re-establishes the discriminant and narrows to `_includesMaybeString`.
type Shape = { kind: 'a'; data: string } | { kind: 'b'; data: number[] };
declare const init: Shape;
declare const fragment: Partial<Shape>;
let w1: Shape = init;
// @ts-expect-error the write crosses the declared or narrowed type on purpose, and the read sees the runtime value
w1 = { kind: 'a', data: 'hi', ...fragment };
w1.data.at(0);
let w2: Shape = init;
w2 = { ...fragment, kind: 'a', data: 'hi' };
w2.data.includes('h');
