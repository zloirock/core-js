import "core-js/modules/es.array.includes";
// The call omits its argument. The inner default supplies the array
// whose includes method needs the global patch.
const list = [];
function use() {/* empty */}
function withDefault({
  i2: {
    includes
  } = list
} = {}) {
  return includes;
}
use(withDefault());