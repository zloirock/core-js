// Both declarator-bound `a = new C()` and assignment-bound `b = new C()` are tracked cleanly in the
// class closure, so with no writes to `items`, `this.items.at(0)` narrows to `_atMaybeArray`.
class C {
  items = [1, 2, 3];
  getFirst() { return this.items.at(0); }
}
const a = new C();
let b;
b = new C();
a.getFirst();
