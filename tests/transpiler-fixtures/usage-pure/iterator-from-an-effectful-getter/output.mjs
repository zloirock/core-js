import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
var _ref;
// Reading hit invokes an accessor before the string is returned.
// Keep that read when assigning the iterator.
let hits = 0,
  it;
const box = {
  get hit() {
    hits++;
    return 1;
  }
};
({
  slot: _ref
} = {
  get slot() {
    box.hit;
    return 'abc';
  }
});
it = _getIteratorMethod(_ref);
use(it, hits);