import _at from "@core-js/pure/actual/instance/at";
import _trimEndMaybeString from "@core-js/pure/actual/string/instance/trim-end";
// A loop can keep a value and change the label beside it: every branch calls one function with another
// label, and the value goes through the call as an argument or is read by the function itself. The value
// stays the one the loop began with, so following the branches in another order finds nothing new. Nothing
// is certain about a value handed on by a call, and its read gets the version for any receiver.
function wrap(value, label) {
  return {
    value,
    label
  };
}
export function byArgument(mode) {
  for (let i = 0; i < 2; i++) {
    var {
      value: rows,
      label
    } = !rows ? {
      value: ['a'],
      label: 'a'
    } : mode === 0 ? wrap(rows, 'b') : mode === 1 ? wrap(rows, 'c') : wrap(rows, 'd');
    use(label);
  }
  return _at(rows).call(rows, 0);
}
export function byClosure(mode) {
  const mark = label => ({
    value: rows,
    label
  });
  for (let i = 0; i < 2; i++) {
    var {
      value: rows,
      label
    } = !rows ? {
      value: 'd',
      label: 'a'
    } : mode === 0 ? mark('b') : mode === 1 ? mark('c') : mark('d');
    use(label);
  }
  return _trimEndMaybeString(rows).call(rows);
}