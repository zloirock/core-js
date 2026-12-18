import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.fill";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.find-index";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Parameter type annotations resolve `typeof convert` in outer scope (`number[]`), not body `string`.
// Each parameter form uses a distinct array method so all five forms are independently observable.
declare function convert(input: number): number[];
function read(value: ReturnType<typeof convert> = [1]) {
  function convert(input: string) {
    return input;
  }
  return value.includes(1);
}
function rest(...values: ReturnType<typeof convert>[]) {
  function convert(input: string) {
    return input;
  }
  return values[0].at(0);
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
  return value.find(x => x > 0);
}
function array([value]: ReturnType<typeof convert>[] = [[1]]) {
  function convert(input: string) {
    return input;
  }
  return value.findIndex(x => x > 0);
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
    value.fill(0);
  }
}
new Box();