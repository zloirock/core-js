import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
// Both heads read the outer key before the body declares its own.
// Keep the matching instance polyfills even when the head is nested.
const catchKey = "at";
const loopKey = "includes";
try {
  throw [3];
} catch (_ref) {
  let read = _at(_ref);
  {
    const catchKey = "catch";
    use(catchKey, read);
  }
}
for (const _ref2 of [{
  row: [3]
}]) {
  const read = _includesMaybeArray(_ref2.row);
  {
    const loopKey = "loop";
    use(loopKey, read);
  }
}