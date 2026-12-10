// `(x as Promise<any>).finally(cb)` returns a Promise, so `.at(0)` injects no `es.array.at` or `es.string.at`.
// @ts-expect-error Promise has no .at; verifies Promise narrowing suppresses generic .at
(x as Promise<any>).finally(cb).at(0);
