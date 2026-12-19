import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Parameter type annotations resolve `typeof convert` in outer scope (`number[]`), not body `string`.
// Every parameter form injects the array-specific `includes` helper instead of the string one.
declare function convert(input: number): number[];
function read(value: ReturnType<typeof convert> = [1]) {
  function convert(input: string) {
    return input;
  }
  return _includesMaybeArray(value).call(value, 1);
}
function rest(...values: ReturnType<typeof convert>[]) {
  var _ref;
  function convert(input: string) {
    return input;
  }
  return _includesMaybeArray(_ref = values[0]).call(_ref, 1);
}
function object({
  value
}: {
  value: ReturnType<typeof convert>;
} = {
  value: [1]
}) {
  function convert(input: string) {
    return input;
  }
  return _includesMaybeArray(value).call(value, 1);
}
function array([value]: ReturnType<typeof convert>[] = [[1]]) {
  function convert(input: string) {
    return input;
  }
  return _includesMaybeArray(value).call(value, 1);
}
read();
rest([1]);
object();
array();
class Box {
  constructor(public value: ReturnType<typeof convert> = [1]) {
    function convert(input: string) {
      return input;
    }
    _includesMaybeArray(value).call(value, 1);
  }
}
new Box();