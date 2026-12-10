import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Computed-key sibling with `Symbol.iterator` synthesizes a parameter default object for the
// IIFE while preserving user-written binding defaults in parameter scope.
(function f({
  from = [],
  [_Symbol$iterator]: it
} = {
  from: _Array$from,
  [_Symbol$iterator]: _getIteratorMethod(Array)
}) {
  return [from([1]), it];
})();
(function g({
  from: alias = [],
  [_Symbol$iterator]: it
} = {
  from: _Array$from,
  [_Symbol$iterator]: _getIteratorMethod(Array)
}) {
  return [alias([2]), it];
})();
(function h({
  of,
  [_Symbol$iterator]: it
} = {
  of: _Array$of,
  [_Symbol$iterator]: _getIteratorMethod(Array)
}) {
  return [of(3), it];
})();
(function k({
  of: aliasOf,
  [_Symbol$iterator]: it
} = {
  of: _Array$of,
  [_Symbol$iterator]: _getIteratorMethod(Array)
}) {
  return [aliasOf(4), it];
})();