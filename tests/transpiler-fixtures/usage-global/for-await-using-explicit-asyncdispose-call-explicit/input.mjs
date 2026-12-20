// Explicit computed-key call `r[Symbol.asyncDispose]()` injects `es.symbol.async-dispose`
// independently of `await using` syntax scaffolding.
async function main(r) {
  await r[Symbol.asyncDispose]();
}
