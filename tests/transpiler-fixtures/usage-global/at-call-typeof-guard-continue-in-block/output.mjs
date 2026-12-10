import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Block `continue` on `typeof x === 'string'` excludes String, leaving only `es.array.at` for `x.at(0)`.
function foo(items) {
  for (const x of items) {
    if (typeof x === 'string') {
      console.log('skipping');
      continue;
    }
    x.at(0);
  }
}