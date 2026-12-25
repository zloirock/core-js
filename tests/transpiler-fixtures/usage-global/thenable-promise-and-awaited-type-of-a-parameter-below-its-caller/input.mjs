// Functions declared below their callers take a literal with `then` beside a promise, awaited, and
// a named thenable beside a list under `Awaited`. Neither value is the list the type starts with, so
// `at` and `includes` get the versions for any receiver.
interface Lazy { then(resolve: (value: string) => void): void }
async function main(promise, text) {
  use((await pending(promise)).at(0));
  use(settled(text).includes('a'));
}
async function pending(source: Promise<string[]> & { then(resolve: (value: string) => void): void }) {
  return await source;
}
function settled(source: Awaited<string[] & Lazy>) {
  return source;
}
