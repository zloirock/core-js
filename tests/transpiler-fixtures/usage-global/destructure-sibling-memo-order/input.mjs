// A nested literal extraction (`rows` -> Array-only `at`) precedes the unknown receiver (`includes`).
const rows = [3, 7];
if (enabled) {
  const first = before(), { y: { at } } = { y: rows }, { includes: other, length } = makeRows();
  use(first, at, other, length);
}
