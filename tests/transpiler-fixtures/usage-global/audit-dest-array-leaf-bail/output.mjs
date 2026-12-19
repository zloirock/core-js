import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Array destructure of non-iterable `Array` must not alias `bar` to `Array`: `bar.of(1)` must
// not inject `es.array.of` (while iterator-family imports come solely from the array pattern).
const [bar] = Array;
bar.of(1);