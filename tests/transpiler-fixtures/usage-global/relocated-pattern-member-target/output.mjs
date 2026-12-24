import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Assign the extracted method to the outer object under the outer key.
// Body declarations must stay in their own scope when pure moves the write.
const box = {};
const key = "read";
for ({
  at: box[key]
} of [[3]]) {
  const box = {};
  const key = "local";
  use(box, key);
}
box.read.call([7], 0);