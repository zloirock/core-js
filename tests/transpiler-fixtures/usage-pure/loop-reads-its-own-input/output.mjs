import _at from "@core-js/pure/actual/instance/at";
import _Math$fround from "@core-js/pure/actual/math/fround";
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
  } of [wrap(row), wrap(row)]) use(_at(row).call(row, 0));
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
  }]) use((target === Math ? _Math$fround : target.fround.bind(target))(x));
}