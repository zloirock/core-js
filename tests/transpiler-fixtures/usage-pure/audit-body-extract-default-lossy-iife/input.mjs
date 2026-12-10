// Computed-key sibling with `Symbol.iterator` synthesizes a parameter default object for the
// IIFE while preserving user-written binding defaults in parameter scope.
(function f({ from = [], [Symbol.iterator]: it } = Array) {
  return [from([1]), it];
})();
(function g({ from: alias = [], [Symbol.iterator]: it } = Array) {
  return [alias([2]), it];
})();
(function h({ of, [Symbol.iterator]: it } = Array) {
  return [of(3), it];
})();
(function k({ of: aliasOf, [Symbol.iterator]: it } = Array) {
  return [aliasOf(4), it];
})();
