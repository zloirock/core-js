import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// A `while` or `for` runs its body only while its test holds and asks the test again before every
// run, so the test narrows the body as an `if` narrows its consequent; the negated test narrows to
// the other arm (`string[]` -> `_atMaybeArray`).
declare function next(): string | string[];
export function firsts(node: string | string[]) {
  while (typeof node === 'string') {
    _atMaybeString(node).call(node, 0);
    node = next();
  }
}
export function scan(item: string | string[]) {
  for (; typeof item === 'string'; item = next()) _includesMaybeString(item).call(item, 'a');
}
export function arrays(list: string | string[]) {
  while (typeof list !== 'string') {
    _atMaybeArray(list).call(list, 0);
    list = next();
  }
}