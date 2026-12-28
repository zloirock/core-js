// Functions declared below their callers take a list beside a choice of types. Every member of
// the choice carries `then`, or is `null`: what `await` gives is what `then` hands over, not the
// list, so `at` and `includes` get the versions for any receiver.
type Lazy = { then(resolve: (value: string) => void): void };
type Tagged = { then(resolve: (value: string) => void): void; tag: 1 };
async function main(list, rows) {
  use((await either(list)).at(0));
  use((await optional(rows)).includes('a'));
}
async function either(source: string[] & (Lazy | Tagged)) {
  return await source;
}
async function optional(source: string[] & (Lazy | null)) {
  return await source;
}
