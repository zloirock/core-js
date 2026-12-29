import _JSON$parse from "@core-js/pure/actual/json/parse";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Extracting JSON.parse must not break the compound assignment beside it.
// The string prefix makes the result a string, so only string at is needed.
export function append(text) {
  let source = '';
  const parse = _JSON$parse;
  const data = source += text;
  return [_atMaybeString(source).call(source, -1), parse(data)];
}