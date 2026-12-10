import _Symbol from "@core-js/pure/actual/symbol/constructor";
// An enclosing block `let Symbol` shadows the parameter default inside the block,
// while the outer `sink(Symbol('x'))` still sees the global `Symbol`.
function hand(x) {
  return x;
}
{
  let Symbol = 1;
  function covered(x = hand(Symbol)) {
    return x;
  }
  covered();
}
sink(_Symbol('x'));