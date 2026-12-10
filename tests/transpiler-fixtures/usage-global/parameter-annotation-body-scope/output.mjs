import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.string.pad-start";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.ends-with";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.starts-with";
import "core-js/modules/web.dom-collections.iterator";
// Parameter type annotations resolve `typeof convert` in body scope (`string`), not outer `number[]`.
// Each parameter form uses a distinct string method so all five forms are independently observable.
declare function convert(input: number): number[];
function read(value: ReturnType<typeof convert> = 'abc') {
  function convert(input: string) {
    return input;
  }
  return value.includes('bc');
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
  value: 'abc'
}) {
  function convert(input: string) {
    return input;
  }
  return value.startsWith('a');
}
function array([value]: ReturnType<typeof convert>[] = ['abc']) {
  function convert(input: string) {
    return input;
  }
  return value.endsWith('c');
}
read();
rest('abc');
object();
array();
class Box {
  constructor(public value: ReturnType<typeof convert> = 'abc') {
    function convert(input: string) {
      return input;
    }
    value.padStart(4);
  }
}
new Box();