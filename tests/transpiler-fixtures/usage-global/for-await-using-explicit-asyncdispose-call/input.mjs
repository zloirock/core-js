// Stage-3 `for await (await using r of asyncIter())` with an explicit `r[Symbol.asyncDispose]()`
// call compiles cleanly with disposal scaffolding (standalone explicit call is locked by the sibling).
async function main() {
  for await (await using r of asyncIter()) {
    await r[Symbol.asyncDispose]();
  }
}
