// A call in a loop's input reads the name the loop will assign. Its type is unknown,
// so at needs the instance fallback. The other loop can also reach Math directly.
function wrap(value) {
  return { value };
}
export function visit() {
  for (var { value: row } of [wrap(row), wrap(row)]) use(row.at(0));
}

function read({ value }) {
  return value;
}
export function compute(flag, x) {
  for (var { value: target } of [flag ? read({ value: target }) : { value: Math }]) use(target.fround(x));
}
