// A call can run a destructuring assignment before its position in the file.
// The cast on the target must not hide the array when choosing support for at.
export function first() {
  let value = 'initial';
  replace();
  return value.at(0);
  function replace() {
    [(value as any)] = [[10]];
  }
}
