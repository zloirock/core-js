import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Both heads read the outer key before the body declares its own.
// Keep the matching instance polyfills even when the head is nested.
const catchKey = "at";
const loopKey = "includes";
try {
  throw [3];
} catch ({
  [catchKey]: read
}) {
  const catchKey = "catch";
  use(catchKey, read);
}
for (const {
  row: {
    [loopKey]: read
  }
} of [{
  row: [3]
}]) {
  const loopKey = "loop";
  use(loopKey, read);
}