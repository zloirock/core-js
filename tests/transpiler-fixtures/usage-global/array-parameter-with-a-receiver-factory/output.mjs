import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.from";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Moving this array parameter would still serve only the fallback.
// Keep the original binding and avoid an extra local declaration.
export function read([{
  data: {
    find
  } = load()
}]) {
  return find;
}