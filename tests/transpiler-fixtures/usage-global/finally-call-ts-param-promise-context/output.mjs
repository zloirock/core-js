import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
// `x.finally(cb)` on `Promise<number>` returns a Promise, so `.at(0)` injects no `es.array.at` or `es.string.at`.
function foo(x: Promise<number>) {
  // @ts-expect-error Promise has no .at; verifies Promise narrowing suppresses generic .at
  x.finally(cb).at(0);
}