import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A `try` block that always returns exits the `typeof x === 'string'` guard despite `finally`, narrowing `x` to `string[]`.
function example(x: string | string[]) {
  if (typeof x === 'string') {
    try {
      return;
    } finally {
      doCleanup();
    }
  }
  _atMaybeArray(x).call(x, -1);
}