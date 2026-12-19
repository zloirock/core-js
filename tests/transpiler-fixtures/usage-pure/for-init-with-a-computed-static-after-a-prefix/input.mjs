// Lowering an empty pattern here would hide the following declarators.
for (let { Array: { [(effect(), 'from')]: from }, ...rest } = (before(), globalThis); test();) {
  use(from, rest);
}
