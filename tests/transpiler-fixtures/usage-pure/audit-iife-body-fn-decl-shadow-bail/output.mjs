// An inner `function helper()` shadows the outer `const helper = [10, 20]`: the IIFE peel
// must bail rather than resolving `return helper` to the outer array, so `peeled.at(0)` stays
// untouched instead of emitting `_atMaybeArray`.
const helper = [10, 20];
const peeled = (() => {
  function helper() {
    return 42;
  }
  return helper;
})();
peeled.at(0);