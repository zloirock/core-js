import _at from "@core-js/pure/actual/instance/at";
// The loop writes a string to a captured array binding through a cast.
// The enclosing declaration initializes the closure. It gives no evidence
// that the receiver of at is still an array after the call.
export function first() {
  let value = ['initial'];
  const replace = () => {
    for (value as any of ['abc']) {}
  };
  replace();
  return _at(value).call(value, 0);
}