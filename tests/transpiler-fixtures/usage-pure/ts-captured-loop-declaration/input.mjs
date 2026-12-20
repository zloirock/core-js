// The loop writes a string to a captured array binding through a cast.
// The enclosing declaration initializes the closure. It gives no evidence
// that the receiver of at is still an array after the call.
export function first() {
  let value = ['initial'];
  const replace = () => {
    for ((value as any) of ['abc']) {}
  };
  replace();
  return value.at(0);
}
