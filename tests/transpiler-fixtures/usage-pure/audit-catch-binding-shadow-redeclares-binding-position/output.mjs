// Catch binding `{ at }` whose body declares a named function expression `function at()`:
// the NFE identifier is a binding position, not a reference to the catch-bound `at`. Both
// plugins skip it, so the catch binding has no references and stays untouched (if misclassified
// as a reference, `at` would extract `_at(_ref)`).
try {
  someCall();
} catch ({
  at
}) {
  const fn = function at() {
    return [1];
  };
  fn();
}