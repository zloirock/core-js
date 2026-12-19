// Destructuring `of` (not `from`) keeps Array recognition observable despite spread and ArrayPattern.
function read(flag) {
  return (([{ of }]) => typeof of)([...[flag ? Array : Set, , before()], after()]);
}
use(read);
