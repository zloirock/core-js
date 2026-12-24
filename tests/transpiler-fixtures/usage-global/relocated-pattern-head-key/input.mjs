// Both heads read the outer key before the body declares its own.
// Keep the matching instance polyfills even when the head is nested.
const catchKey = "at";
const loopKey = "includes";
try {
  throw [3];
} catch ({ [catchKey]: read }) {
  const catchKey = "catch";
  use(catchKey, read);
}
for (const { row: { [loopKey]: read } } of [{ row: [3] }]) {
  const loopKey = "loop";
  use(loopKey, read);
}
