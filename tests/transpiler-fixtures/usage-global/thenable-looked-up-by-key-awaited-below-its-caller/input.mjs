// Functions declared below their callers take a list beside a type looked up by key. `Shapes['lazy']`
// carries `then`: what `await` gives is what `then` hands over, so `at` gets the version for any
// receiver. `Rows[number]` is the element of a list and brings no `then`: `includes` keeps the array
// version.
type Shapes = { lazy: { then(resolve: (value: string) => void): void } };
type Rows = { id: number }[];
async function main(list, rows) {
  use((await looked(list)).at(0));
  use((await counted(rows)).includes('a'));
}
async function looked(source: string[] & Shapes['lazy']) {
  return await source;
}
async function counted(source: string[] & Rows[number]) {
  return await source;
}
