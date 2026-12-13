import "core-js/modules/es.array.at";
// Non-generic return annotation `: number[]` narrows an opaque body regardless of T.
declare const raw: any;
function foo<T>(x: T): number[] {
  return raw;
}
foo('hello').at(-1);