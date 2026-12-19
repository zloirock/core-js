import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// A nested literal extraction (`rows` -> Array-only `at`) precedes the unknown receiver (`includes`).
const rows = [3, 7];
if (enabled) {
  const first = before(),
    {
      y: {
        at
      }
    } = {
      y: rows
    },
    {
      includes: other,
      length
    } = makeRows();
  use(first, at, other, length);
}