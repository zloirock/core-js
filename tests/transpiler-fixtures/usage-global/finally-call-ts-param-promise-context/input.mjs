// `x.finally(cb)` on `Promise<number>` returns a Promise, so `.at(0)` injects no `es.array.at` or `es.string.at`.
function foo(x: Promise<number>) {
  // @ts-expect-error Promise has no .at; verifies Promise narrowing suppresses generic .at
  x.finally(cb).at(0);
}
