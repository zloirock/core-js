// Functions declared below their callers take a list beside a type that redefines one of its
// methods. The redefining part is written first, so a call resolves to its signature: `slice` and
// `concat` hand back strings, and `at` and `includes` get the string versions, not the list's.
interface Cut { slice(): string }
function main(list, rows) {
  use(cut(list).at(0));
  use(joined(rows).includes('a'));
}
function cut(value: Cut & string[]) {
  return value.slice();
}
function joined(value: { concat(): string } & string[]) {
  return value.concat();
}
