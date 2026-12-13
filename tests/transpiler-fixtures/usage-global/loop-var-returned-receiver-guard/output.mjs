import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A returned argument can be a static receiver on one pass and a custom object on another.
// Calls remain in place; the guarded extraction preserves the shared var binding in closures.
// Only of is consumed: returning the second argument does not expose the Array namespace.
function receiver(label, value) {
  log(label);
  return value;
}
for (var {
  w: {
    of
  }
} of [{
  w: receiver(1, Array)
}, {
  w: receiver(2, {
    of: custom
  })
}]) {
  use(of(7), () => of(8));
}