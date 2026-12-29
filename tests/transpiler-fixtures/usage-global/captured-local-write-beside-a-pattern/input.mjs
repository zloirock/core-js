// Extracting JSON.parse moves a write in a closure. The call invalidates
// the string guard, so at must also cover the array installed by swap.
let source = 'abc';
function swap() {
  const { parse } = JSON,
        list = source = [7, 2];
  return parse(list[1]);
}
function read() {
  if (typeof source === 'string') {
    swap();
    return source.at(0);
  }
}
export const result = read();
