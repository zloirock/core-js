import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.math.fround";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A call in a loop's input reads the name the loop will assign. Its type is unknown,
// so at needs the instance fallback. The other loop can also reach Math directly.
function wrap(value) {
  return {
    value
  };
}
export function visit() {
  for (var {
    value: row
  } of [wrap(row), wrap(row)]) use(row.at(0));
}
function read({
  value
}) {
  return value;
}
export function compute(flag, x) {
  for (var {
    value: target
  } of [flag ? read({
    value: target
  }) : {
    value: Math
  }]) use(target.fround(x));
}