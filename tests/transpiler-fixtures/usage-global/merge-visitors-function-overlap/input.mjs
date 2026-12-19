// Async generator syntax (`async function*`) injects async-iterator/Promise syntax modules
// alongside typed `item.includes('x')` without `for await` masking the Function visitor.
async function* gen(items: string[]) {
  yield items[0].includes('x');
}
