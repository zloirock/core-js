import "core-js/modules/es.string.at";
// No function body can supply a literal result. The type query must use
// the parameter annotation, which extracts just string from the union.
declare function pick<T>(v: Extract<T, string>): typeof v;
declare const input: string;
export const result = pick<string | number>(input).at(0);