// An async function returns a Promise even with an unresolvable body: `.catch(...)` stays Promise,
// so chaining `.at(0)` injects no `es.array.at` or `es.string.at`.
async function fetchData() {
  return unknownFunction();
}
fetchData().catch(console.error).at(0);
