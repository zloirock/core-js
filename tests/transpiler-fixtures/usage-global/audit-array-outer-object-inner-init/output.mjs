import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.function.name";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Nested destructuring `const [{ name, tags }] = rows` narrows both string and array slots on
// the init path; distinct multi-family `.at` and `.includes` keep each slot observable.
declare const rows: {
  name: string;
  tags: number[];
}[];
const [{
  name,
  tags
}] = rows;
name.at(0);
tags.includes(1);
export {};