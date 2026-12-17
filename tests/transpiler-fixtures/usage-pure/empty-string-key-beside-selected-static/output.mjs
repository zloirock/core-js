import _Array$from from "@core-js/pure/actual/array/from";
// An empty property name remains a real slot in both arms.
// Keep the static on the Array arm alongside the empty key.
const {
  from,
  '': extra
} = flag ? (Array, {
  from: _Array$from,
  get ''() {
    return Array[''];
  }
}) : Object;
use(from, extra);