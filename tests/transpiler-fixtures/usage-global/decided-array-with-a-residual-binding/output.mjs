import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.function.name";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The selected array supplies both the extracted receiver and a neighbouring binding.
// Build that array only once, including the call in the extracted slot.
const [{
  name
}, count] = typeof Array !== 'undefined' ? [getUser(), 2] : [];
use(name, count);