import "core-js/modules/es.array.includes";
// Generic return type `: T | null` resolves from the call argument `[1, 2, 3]` despite an opaque body.
declare const raw: any;
function foo<T>(x: T): T | null {
  return raw;
}
foo([1, 2, 3])?.includes(1);