// An empty property name remains a real slot in both arms.
// Keep the static on the Array arm alongside the empty key.
const { from, '': extra } = flag ? Array : Object;
use(from, extra);
