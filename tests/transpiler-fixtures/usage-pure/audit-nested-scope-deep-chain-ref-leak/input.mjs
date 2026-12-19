// Nested function scopes keep their own temporary `_ref` declarations without
// leaking across scope boundaries.
function outer(x) {
  const first = x?.at(0)?.at(0)?.at(0)?.includes(1);
  function inner(y) {
    return y?.flat()?.findLast(Boolean);
  }
  return [first, inner(x)];
}
