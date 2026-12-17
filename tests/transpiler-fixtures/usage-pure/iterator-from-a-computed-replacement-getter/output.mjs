import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
var _ref;
// The later getter wins and reads its original receiver. Extract the
// iterator from the returned string, not the initial array.
const key = 'profile';
let it;
({
  profile: _ref
} = {
  profile: [1],
  items: 'abc',
  get [key]() {
    return this.items;
  }
});
it = _getIteratorMethod(_ref);
use(it);