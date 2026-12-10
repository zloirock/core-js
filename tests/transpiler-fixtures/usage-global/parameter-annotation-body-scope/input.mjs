// Parameter type annotations resolve `typeof convert` in body scope (`string`), not outer `number[]`.
// Each parameter form uses a distinct string method so all five forms are independently observable.
declare function convert(input: number): number[];
function read(value: ReturnType<typeof convert> = 'abc') {
  function convert(input: string) { return input; }
  return value.includes('bc');
}
function rest(...values: ReturnType<typeof convert>[]) {
  function convert(input: string) { return input; }
  return values[0].at(0);
}
function object({ value }: { value: ReturnType<typeof convert> } = { value: 'abc' }) {
  function convert(input: string) { return input; }
  return value.startsWith('a');
}
function array([value]: ReturnType<typeof convert>[] = ['abc']) {
  function convert(input: string) { return input; }
  return value.endsWith('c');
}
read();
rest('abc');
object();
array();
class Box {
  constructor(public value: ReturnType<typeof convert> = 'abc') {
    function convert(input: string) { return input; }
    value.padStart(4);
  }
}
new Box();
