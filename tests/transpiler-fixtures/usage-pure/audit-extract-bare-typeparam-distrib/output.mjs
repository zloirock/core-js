import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// Both the parameter type and the returned argument identify a string.
// The literal also allows body inference to select string at and includes.
function pick<T>(v: Extract<T, string>): typeof v {
  return v;
}
const r = pick<string | number>('a');
_atMaybeString(r).call(r, 0);
_includesMaybeString(r).call(r, 'x');