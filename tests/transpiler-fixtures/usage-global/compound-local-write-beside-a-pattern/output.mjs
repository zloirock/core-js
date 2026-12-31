import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.at";
// Extracting JSON.parse must not break the compound assignment beside it.
// The string prefix makes the result a string, so only string at is needed.
export function append(text) {
  let source = '';
  const {
      parse
    } = JSON,
    data = source += text;
  return [source.at(-1), parse(data)];
}