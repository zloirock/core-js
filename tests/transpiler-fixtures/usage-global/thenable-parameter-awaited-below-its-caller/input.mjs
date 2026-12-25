// Functions declared below their callers take a parameter typed as a builtin beside a literal with
// `then`: a collection and a list. What `await` gives is what `then` hands over, not the builtin, so
// `at` and `includes` get the versions for any receiver.
async function main(map, list) {
  use((await keyed(map)).at(0));
  use((await listed(list)).includes('a'));
}
async function keyed(source: Map<string, number> & { then(resolve: (value: string) => void): void }) {
  return await source;
}
async function listed(source: string[] & { then(resolve: (value: string) => void): void }) {
  return await source;
}
