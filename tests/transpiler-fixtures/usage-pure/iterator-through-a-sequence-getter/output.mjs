import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
// Keep the getter in the selected literal and dispatch on
// its result even after a sequence prefix.
const box = {
  get hit() {
    effect();
  }
};
const it = _getIteratorMethod((0, {
  get slot() {
    box.hit;
    return 'abc';
  }
}).slot);
use(it);