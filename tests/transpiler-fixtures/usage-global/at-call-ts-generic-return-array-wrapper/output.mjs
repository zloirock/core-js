import "core-js/modules/es.array.at";
// Generic return annotation `: Array<T>` narrows an opaque body to Array.
declare const raw: any;
function foo<T>(x: T): Array<T> {
  return raw;
}
foo('x').at(-1);