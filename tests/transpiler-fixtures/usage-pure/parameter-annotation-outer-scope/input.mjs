// Parameter type annotations resolve `typeof convert` in outer scope (`number[]`), not body `string`.
// Every parameter form injects the array-specific `includes` helper instead of the string one.
declare function convert(input: number): number[];
function read(value: ReturnType<typeof convert> = [1]) {
  function convert(input: string) { return input; }
  return value.includes(1);
}
function rest(...values: ReturnType<typeof convert>[]) {
  function convert(input: string) { return input; }
  return values[0].includes(1);
}
function object({ value }: { value: ReturnType<typeof convert> } = { value: [1] }) {
  function convert(input: string) { return input; }
  return value.includes(1);
}
function array([value]: ReturnType<typeof convert>[] = [[1]]) {
  function convert(input: string) { return input; }
  return value.includes(1);
}
read();
rest([1]);
object();
array();
class Box {
  constructor(public value: ReturnType<typeof convert> = [1]) {
    function convert(input: string) { return input; }
    value.includes(1);
  }
}
new Box();
