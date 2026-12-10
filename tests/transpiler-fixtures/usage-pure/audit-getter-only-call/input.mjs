// Object-literal getter returning an array literal: object-member resolution follows the
// getter body's return value and narrows `obj.fn.at(0)` to `_atMaybeArray`.
const obj = {
  get fn() {
    return [1, 2, 3];
  }
};
obj.fn.at(0);
