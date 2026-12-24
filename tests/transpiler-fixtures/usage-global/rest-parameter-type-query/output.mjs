import "core-js/modules/es.array.at";
// The value query names the whole rest parameter. Its type is an array
// even when the explicitly chosen element type is string.
declare function collect<T>(...values: T[]): typeof values;
export const result = collect<string>('x').at(0);