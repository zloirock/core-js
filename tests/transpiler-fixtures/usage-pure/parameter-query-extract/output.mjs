import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// No function body can supply a literal result. The type query must use
// the parameter annotation, which extracts just string from the union.
declare function pick<T>(v: Extract<T, string>): typeof v;
declare const input: string;
export const result = _atMaybeString(_ref = pick<string | number>(input)).call(_ref, 0);