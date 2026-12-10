// A dynamic computed sibling beside `Array.of` in a `for-of` realm head keeps `es.array.of`
// observable independently of `for-of` syntax's `es.array.from`.
export function read(key) {
  for (const { globalThis: { [key]: value, Array: { of } } } of [globalThis]) return [value, of];
}
