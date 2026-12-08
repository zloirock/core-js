// Class method with computed `[Symbol.iterator]` key substitutes the pure `symbol/iterator` entry
// and narrows the array `.values()` call inside the body.
// `for-of` over a custom class iterator does not narrow element types, so `.at(0)` stays generic.
class Box {
  [Symbol.iterator]() {
    return ['a', 'b', 'c'].values();
  }
}
const b = new Box();
for (const x of b) x.at(0);
