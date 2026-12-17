import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// An empty property name remains a real slot in both arms.
// Keep the static on the Array arm alongside the empty key.
const {
  from,
  '': extra
} = flag ? Array : Object;
use(from, extra);