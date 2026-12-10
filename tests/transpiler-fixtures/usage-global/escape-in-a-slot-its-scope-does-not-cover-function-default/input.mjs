// An enclosing block `let Symbol` shadows the parameter default inside the block,
// so no `es.symbol.*` polyfills are injected.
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
