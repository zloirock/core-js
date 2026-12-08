import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
// Shadowed `undefined` inside a guard-shaped conditional (wrapped or bare) is a live runtime
// value: neither the alias nor the direct conditional narrows to `Array`, so both `.includes`
// and `.at` keep their string polyfills (`es.string.includes`, `es.string.at`) alongside array.
export function readAlias(flag: boolean, undefined: any) {
  const g = flag ? undefined as any : globalThis;
  if (g) return g.Array.of(1).includes(1);
}
export function readDirect(flag: boolean, undefined: any) {
  return (flag ? undefined as any : globalThis).Array.from([1]).at(-1);
}