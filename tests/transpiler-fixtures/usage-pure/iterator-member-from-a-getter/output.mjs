import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
var _ref;
// An assignment to a member still needs the method from the
// returned string, with the getter prefix evaluated once.
const box = {
  get hit() {
    effect();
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
null == _ref ? _ref[""] : out.it = _getIteratorMethod(_ref);