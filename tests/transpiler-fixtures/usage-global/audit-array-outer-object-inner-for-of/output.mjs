import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Nested `for-of` destructuring `for (const [{ name, tags }] of rows)` narrows both string and
// array slots via the key-path classifier; distinct `.at` and `.includes` keep each slot observable.
declare const rows: {
  name: string;
  tags: number[];
}[][];
for (const [{
  name,
  tags
}] of rows) {
  name.at(0);
  tags.includes(1);
}