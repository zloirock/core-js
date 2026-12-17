// Run the computed key before binding the method and copying the rest.
for (let { Array: { [(effect(), 'from')]: from }, ...rest } = globalThis; test();) {
  use(from, rest);
}
