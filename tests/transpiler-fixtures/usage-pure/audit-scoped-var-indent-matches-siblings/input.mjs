// Optional-chain `.flat?.().at` inside a nested block places `var _ref;` at the start of the
// inner `if` block (note: unplugin's structural AST comparator checks block placement, while
// exact source indentation is covered by formatting/unit checks).
function probe(arr) {
  if (arr) {
    const head = new (arr.flat?.().at)(0);
    return head;
  }
  return null;
}
export { probe };
