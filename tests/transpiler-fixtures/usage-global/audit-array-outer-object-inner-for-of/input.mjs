// Nested `for-of` destructuring `for (const [{ name, tags }] of rows)` narrows both string and
// array slots via the key-path classifier; distinct `.at` and `.includes` keep each slot observable.
declare const rows: { name: string; tags: number[] }[][];
for (const [{ name, tags }] of rows) {
  name.at(0);
  tags.includes(1);
}
