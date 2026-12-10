import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A `finally` block that always throws exits the `typeof x === 'string'` guard, narrowing `x` to `string[]`.
function example(x: string | string[]) {
  if (typeof x === 'string') {
    try {
      doFirst();
    } finally {
      throw new Error();
    }
  }
  _atMaybeArray(x).call(x, -1);
}