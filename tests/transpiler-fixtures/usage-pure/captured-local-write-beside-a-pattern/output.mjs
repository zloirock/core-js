import _at from "@core-js/pure/actual/instance/at";
import _JSON$parse from "@core-js/pure/actual/json/parse";
// Extracting JSON.parse moves a write in a closure. The call invalidates
// the string guard, so at must also cover the array installed by swap.
let source = 'abc';
function swap() {
  const parse = _JSON$parse;
  const list = source = [7, 2];
  return parse(list[1]);
}
function read() {
  if (typeof source === 'string') {
    swap();
    return _at(source).call(source, 0);
  }
}
export const result = read();