// Retain the key effect in the native pattern before copying the rest.
for (let { Array: { [(effect(), 'from')]: from }, ...rest } = globalThis; test();) {
  use(from, rest);
}
